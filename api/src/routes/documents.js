import { Router } from 'express';
import multer from 'multer';
import crypto from 'node:crypto';
import path from 'node:path';
import fs from 'node:fs';
import { prisma } from '../prisma.js';
import { requireAuth, trimmed } from '../middleware.js';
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

const removeQuietly = (storedName) => {
  try {
    fs.unlinkSync(path.join(UPLOAD_DIR, storedName));
  } catch {
    /* already gone */
  }
};

// POST /api/documents  (multipart: file, kind, applicationId?)
router.post('/', (req, res) => {
  upload.single('file')(req, res, async (err) => {
    if (err) {
      const tooBig = err.code === 'LIMIT_FILE_SIZE';
      return res.status(400).json({ error: tooBig ? 'That file is larger than 10 MB.' : err.message });
    }
    if (!req.file) return res.status(400).json({ error: 'Choose a file to upload.' });

    const kind = trimmed(req.body?.kind, 60) || 'other';
    let applicationId = null;

    if (req.body?.applicationId) {
      applicationId = Number(req.body.applicationId) || null;
      const owned = applicationId
        ? await prisma.application.findFirst({ where: { id: applicationId, studentId: req.user.id } })
        : null;
      if (!owned) {
        removeQuietly(req.file.filename);
        return res.status(400).json({ error: 'That application was not found.' });
      }
    }

    const document = await prisma.document.create({
      data: {
        studentId: req.user.id,
        applicationId,
        kind,
        originalName: req.file.originalname.slice(0, 255),
        storedName: req.file.filename,
        mimeType: req.file.mimetype,
        sizeBytes: req.file.size,
      },
      select: {
        id: true, kind: true, originalName: true, mimeType: true, sizeBytes: true,
        status: true, createdAt: true,
      },
    });

    void notifyDocumentUploaded({ documentId: document.id });
    res.status(201).json({ document });
  });
});

// GET /api/documents/:id/file — the student who owns it, or staff.
router.get('/:id/file', async (req, res) => {
  const document = await prisma.document.findUnique({ where: { id: Number(req.params.id) || 0 } });
  if (!document) return res.status(404).json({ error: 'Document not found.' });

  const isStaff = ['SUPER_ADMIN', 'ADMIN', 'BRANCH_MANAGER', 'COUNSELLOR'].includes(req.user.role);
  if (!isStaff && document.studentId !== req.user.id) {
    return res.status(403).json({ error: 'You do not have access to this document.' });
  }

  const filePath = path.join(UPLOAD_DIR, path.basename(document.storedName));
  if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'That file is no longer on the server.' });

  res.setHeader('Content-Type', document.mimeType);
  res.setHeader('Content-Disposition', `inline; filename="${encodeURIComponent(document.originalName)}"`);
  res.sendFile(filePath);
});

// DELETE /api/documents/:id — students may remove their own, while it is still pending.
router.delete('/:id', async (req, res) => {
  const document = await prisma.document.findUnique({ where: { id: Number(req.params.id) || 0 } });
  if (!document) return res.status(404).json({ error: 'Document not found.' });

  const isStaff = ['SUPER_ADMIN', 'ADMIN', 'BRANCH_MANAGER', 'COUNSELLOR'].includes(req.user.role);
  if (!isStaff) {
    if (document.studentId !== req.user.id) {
      return res.status(403).json({ error: 'You do not have access to this document.' });
    }
    if (document.status === 'APPROVED') {
      return res.status(409).json({ error: 'This document has been approved and can no longer be removed.' });
    }
  }

  await prisma.document.delete({ where: { id: document.id } });
  removeQuietly(document.storedName);
  res.json({ ok: true });
});

export default router;
