import { Router } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { prisma } from '../prisma.js';
import { requireAuth, trimmed, STAFF, studentScope } from '../middleware.js';
import { notifyDocumentUploaded } from '../notify.js';

const router = Router();
router.use(requireAuth);

// Uploads live outside the web root; they are only served through this router.
export const UPLOAD_DIR = process.env.UPLOAD_DIR || path.resolve(process.cwd(), 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const MAX_BYTES = 10 * 1024 * 1024;
const ALLOWED = new Set([
  'application/pdf',
  'image/jpeg',
  'image/png',
  'image/heic',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
]);
const EXTENSION = {
  'application/pdf': '.pdf',
  'image/jpeg': '.jpg',
  'image/png': '.png',
  'image/heic': '.heic',
  'application/msword': '.doc',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document': '.docx',
};

const upload = multer({
  storage: multer.diskStorage({
    destination: (req, file, cb) => cb(null, UPLOAD_DIR),
    // The stored name is random, so a crafted filename cannot escape the folder.
    filename: (req, file, cb) =>
      cb(null, `${Date.now()}-${crypto.randomBytes(12).toString('hex')}${EXTENSION[file.mimetype] || ''}`),
  }),
  limits: { fileSize: MAX_BYTES, files: 1 },
  fileFilter: (req, file, cb) => {
    if (!ALLOWED.has(file.mimetype)) {
      cb(new Error('Upload a PDF, Word file, JPG or PNG.'));
      return;
    }
    cb(null, true);
  },
});

/** Runs multer for one file and answers the upload errors in plain words. */
export function receiveFile(req, res) {
  return new Promise((resolve) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        const tooBig = err.code === 'LIMIT_FILE_SIZE';
        res.status(400).json({ error: tooBig ? 'That file is larger than 10 MB.' : err.message });
        resolve(null);
        return;
      }
      if (!req.file) {
        res.status(400).json({ error: 'Choose a file to upload.' });
        resolve(null);
        return;
      }
      resolve(req.file);
    });
  });
}

export const documentCard = {
  id: true, kind: true, originalName: true, mimeType: true, sizeBytes: true,
  status: true, reviewNote: true, applicationId: true, createdAt: true,
  uploadedBy: { select: { id: true, fullName: true, role: true } },
};

/**
 * Who may open or remove a document:
 * the student; staff who can see that student (admins all, branch staff their
 * branch); the partner agency that registered the student; and the university
 * an application went to, for documents on that application or not tied to any.
 */
export async function documentAccess(user, document) {
  if (document.studentId === user.id) return 'owner';
  const student = await prisma.user.findUnique({
    where: { id: document.studentId },
    select: { id: true, branchId: true, agencyId: true },
  });
  if (!student) return null;
  if (STAFF.includes(user.role)) {
    const scope = studentScope(user);
    if (scope.id === -1) return null;
    if (scope.branchId && student.branchId !== scope.branchId) return null;
    return 'staff';
  }
  if (user.role === 'PARTNER' && user.agencyId && student.agencyId === user.agencyId) return 'partner';
  if (user.role === 'INSTITUTION' && user.universityId) {
    const sent = await prisma.application.findFirst({
      where: {
        studentId: student.id,
        status: { not: 'DRAFT' },
        programme: { universityId: user.universityId },
        ...(document.applicationId ? { id: document.applicationId } : {}),
      },
      select: { id: true },
    });
    if (sent) return 'institution';
  }
  return null;
}

export const removeQuietly = (storedName) => {
  try {
    fs.unlinkSync(path.join(UPLOAD_DIR, storedName));
  } catch {
    /* already gone */
  }
};

// POST /api/documents  (multipart: file, kind, applicationId?)
router.post('/', async (req, res) => {
  const file = await receiveFile(req, res);
  if (!file) return;

  const kind = trimmed(req.body?.kind, 60) || 'other';
  let applicationId = null;

  if (req.body?.applicationId) {
    applicationId = Number(req.body.applicationId) || null;
    const owned = applicationId
      ? await prisma.application.findFirst({ where: { id: applicationId, studentId: req.user.id } })
      : null;
    if (!owned) {
      removeQuietly(file.filename);
      return res.status(400).json({ error: 'That application was not found.' });
    }
  }

  const document = await prisma.document.create({
    data: {
      studentId: req.user.id,
      applicationId,
      kind,
      originalName: file.originalname.slice(0, 255),
      storedName: file.filename,
      mimeType: file.mimetype,
      sizeBytes: file.size,
    },
    select: documentCard,
  });

  void notifyDocumentUploaded({ documentId: document.id });
  res.status(201).json({ document });
});

// GET /api/documents/:id/file — the student who owns it, or staff.
router.get('/:id/file', async (req, res) => {
  const document = await prisma.document.findUnique({ where: { id: Number(req.params.id) || 0 } });
  if (!document) return res.status(404).json({ error: 'Document not found.' });

  if (!(await documentAccess(req.user, document))) {
    return res.status(403).json({ error: 'You do not have access to this document.' });
  }

  const filePath = path.join(UPLOAD_DIR, path.basename(document.storedName));
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'That file is no longer on the server.' });

  res.setHeader('Content-Type', document.mimeType);
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(document.originalName)}"`);
  res.sendFile(filePath);
});

// DELETE /api/documents/:id — staff may remove any they can see; the student,
// or the partner agency that registered them, while it is not yet approved.
// A university can open documents but not remove them.
router.delete('/:id', async (req, res) => {
  const document = await prisma.document.findUnique({ where: { id: Number(req.params.id) || 0 } });
  if (!document) return res.status(404).json({ error: 'Document not found.' });

  const access = await documentAccess(req.user, document);
  if (!access || access === 'institution') {
    return res.status(403).json({ error: 'You do not have access to this document.' });
  }
  if (access !== 'staff') {
    if (document.status === 'APPROVED') {
      return res.status(409).json({ error: 'This document has been approved and can no longer be removed.' });
    }
  }

  await prisma.document.delete({ where: { id: document.id } });
  removeQuietly(document.storedName);
  res.json({ ok: true });
});

export default router;
