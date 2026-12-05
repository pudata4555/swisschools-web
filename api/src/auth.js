import { Router } from 'express';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import crypto from 'node:crypto';
import { prisma } from './prisma.js';
import { sendMail } from './mailer.js';
import { passwordProblem } from './password.js';

const router = Router();

const MAX_TRIES = 5;
const LOCK_MINUTES = 15;
const VERIFY_MINUTES = 24 * 60;
const RESET_MINUTES = 60;

const appUrl = () => process.env.APP_URL || 'https://swisschools.com';
const sha256 = (s) => crypto.createHash('sha256').update(s).digest('hex');
const clean = (v) => {
  const s = String(v ?? '').trim();
  return s ? s.slice(0, 80) : null;
};
const publicUser = (u) => ({
  id: u.id,
  email: u.email,
  fullName: u.fullName,
  phone: u.phone,
  country: u.country,
  emailVerified: u.emailVerified,
});

// One-time token: the raw value goes in the email link, only its hash is stored.
async function issueToken(userId, purpose, minutes) {
  const raw = crypto.randomBytes(32).toString('hex');
  await prisma.authToken.create({
    data: { userId, purpose, tokenHash: sha256(raw), expiresAt: new Date(Date.now() + minutes * 60_000) },
  });
  return raw;
}

async function consumeToken(raw, purpose) {
  if (typeof raw !== 'string' || raw.length !== 64) return null;
  const row = await prisma.authToken.findUnique({ where: { tokenHash: sha256(raw) } });
  if (!row || row.purpose !== purpose || row.usedAt || row.expiresAt < new Date()) return null;
  await prisma.authToken.update({ where: { id: row.id }, data: { usedAt: new Date() } });
  return row.userId;
}

async function sendVerification(user) {
  const raw = await issueToken(user.id, 'verify', VERIFY_MINUTES);
  await sendMail({
    to: user.email,
    subject: 'Confirm your SwisSchools account',
    text:
      `Welcome to SwisSchools.\n\nConfirm your email within 24 hours by opening this link:\n` +
      `${appUrl()}/verify?token=${raw}\n\nIf you did not sign up, you can ignore this email.`,
  });
}

// Middleware: checks the Bearer token and sets req.userId.
export function requireAuth(req, res, next) {
  const h = req.headers.authorization || '';
  const token = h.startsWith('Bearer ') ? h.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Please log in.' });
  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    req.userId = Number(payload.sub);
    next();
  } catch {
    return res.status(401).json({ error: 'Your session has ended. Please log in again.' });
  }
}

// POST /api/auth/register  { email, password, fullName, phone?, country? }
router.post('/register', async (req, res) => {
  const b = req.body || {};
  const email = String(b.email || '').trim().toLowerCase();
  const fullName = String(b.fullName || '').trim();
  const password = String(b.password || '');

  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid email address.' });
  if (fullName.length < 2) return res.status(400).json({ error: 'Enter your full name.' });
  const pwError = passwordProblem(password);
  if (pwError) return res.status(400).json({ error: pwError });

  if (await prisma.user.findUnique({ where: { email } })) {
    return res.status(409).json({ error: 'An account with this email already exists. Log in, or reset your password.' });
  }

  const user = await prisma.user.create({
    data: {
      email,
      fullName: fullName.slice(0, 120),
      passwordHash: await bcrypt.hash(password, 12),
      phone: clean(b.phone),
      country: clean(b.country),
    },
  });

  let emailSent = true;
  try {
    await sendVerification(user);
  } catch (err) {
    emailSent = false;
    console.error('Verification email failed:', err.message);
  }
  res.status(201).json({
    user: publicUser(user),
    emailSent,
    message: emailSent ? 'Check your email to confirm your account.' : 'Your account is created, but we could not send the confirmation email. Use "resend" on the login page.',
  });
});

// POST /api/auth/verify  { token }
router.post('/verify', async (req, res) => {
  const userId = await consumeToken(req.body?.token, 'verify');
  if (!userId) return res.status(400).json({ error: 'This link has expired or was already used. Request a new one.' });
  await prisma.user.update({ where: { id: userId }, data: { emailVerified: true } });
  res.json({ ok: true, message: 'Your email is confirmed. You can log in now.' });
});

// POST /api/auth/resend-verification  { email }   (always answers the same way)
router.post('/resend-verification', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  if (user && !user.emailVerified) {
    try { await sendVerification(user); } catch (err) { console.error('Resend failed:', err.message); }
  }
  res.json({ ok: true, message: 'If that account needs confirming, we have sent a new link.' });
});

// POST /api/auth/login  { email, password }
router.post('/login', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const password = String(req.body?.password || '');
  if (!email || !password) return res.status(400).json({ error: 'Enter your email and password.' });

  const user = await prisma.user.findUnique({ where: { email } });
  const wrong = () => res.status(401).json({ error: 'Wrong email or password.' });
  if (!user) return wrong();

  if (user.lockedUntil && user.lockedUntil > new Date()) {
    const mins = Math.ceil((user.lockedUntil - new Date()) / 60_000);
    return res.status(423).json({ error: `Too many wrong tries. Try again in ${mins} minute(s), or reset your password.` });
  }

  const ok = await bcrypt.compare(password, user.passwordHash);
  if (!ok) {
    const tries = user.failedLogins + 1;
    const lock = tries >= MAX_TRIES;
    await prisma.user.update({
      where: { id: user.id },
      data: { failedLogins: lock ? 0 : tries, lockedUntil: lock ? new Date(Date.now() + LOCK_MINUTES * 60_000) : null },
    });
    if (lock) return res.status(423).json({ error: `Too many wrong tries. Account locked for ${LOCK_MINUTES} minutes.` });
    return wrong();
  }

  if (!user.emailVerified) {
    return res.status(403).json({ error: 'Confirm your email first. Check your inbox, or request a new link.', needsVerification: true });
  }

  await prisma.user.update({ where: { id: user.id }, data: { failedLogins: 0, lockedUntil: null } });
  const token = jwt.sign({ sub: String(user.id) }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.json({ token, user: publicUser(user) });
});

// POST /api/auth/forgot  { email }   (always answers the same way, so it cannot be used to find accounts)
router.post('/forgot', async (req, res) => {
  const email = String(req.body?.email || '').trim().toLowerCase();
  const user = email ? await prisma.user.findUnique({ where: { email } }) : null;
  if (user) {
    try {
      const raw = await issueToken(user.id, 'reset', RESET_MINUTES);
      await sendMail({
        to: user.email,
        subject: 'Reset your SwisSchools password',
        text: `We received a request to reset your password.\n\nOpen this link within 60 minutes to choose a new one:\n` +
          `${appUrl()}/reset-password?token=${raw}\n\nIf you did not ask for this, ignore this email. Your password stays the same.`,
      });
    } catch (err) {
      console.error('Reset email failed:', err.message);
    }
  }
  res.json({ ok: true, message: 'If an account exists for that email, we have sent a reset link.' });
});

// POST /api/auth/reset  { token, password }
router.post('/reset', async (req, res) => {
  const password = String(req.body?.password || '');
  const pwError = passwordProblem(password);
  if (pwError) return res.status(400).json({ error: pwError });

  const userId = await consumeToken(req.body?.token, 'reset');
  if (!userId) return res.status(400).json({ error: 'This reset link has expired or was already used. Request a new one.' });

  await prisma.user.update({
    where: { id: userId },
    data: { passwordHash: await bcrypt.hash(password, 12), failedLogins: 0, lockedUntil: null },
  });
  res.json({ ok: true, message: 'Your password is changed. You can log in now.' });
});

// GET /api/auth/me
router.get('/me', requireAuth, async (req, res) => {
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user) return res.status(401).json({ error: 'Please log in.' });
  res.json({ user: publicUser(user) });
});

// PATCH /api/auth/me  { fullName?, phone?, country? }
router.patch('/me', requireAuth, async (req, res) => {
  const b = req.body || {};
  const data = {};
  if (typeof b.fullName === 'string' && b.fullName.trim().length >= 2) data.fullName = b.fullName.trim().slice(0, 120);
  if ('phone' in b) data.phone = clean(b.phone);
  if ('country' in b) data.country = clean(b.country);
  const user = await prisma.user.update({ where: { id: req.userId }, data });
  res.json({ user: publicUser(user) });
});

// POST /api/auth/change-password  { currentPassword, newPassword }   (logged-in students)
router.post('/change-password', requireAuth, async (req, res) => {
  const current = String(req.body?.currentPassword || '');
  const next = String(req.body?.newPassword || '');
  const user = await prisma.user.findUnique({ where: { id: req.userId } });
  if (!user || !(await bcrypt.compare(current, user.passwordHash))) {
    return res.status(401).json({ error: 'Your current password is not right.' });
  }
  const pwError = passwordProblem(next);
  if (pwError) return res.status(400).json({ error: pwError });
  await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await bcrypt.hash(next, 12) } });
  res.json({ ok: true, message: 'Your password is changed.' });
});

export default router;
