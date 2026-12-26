import jwt from 'jsonwebtoken';
import { prisma } from './prisma.js';

/** What the browser is allowed to see about a person. */
export const publicUser = (u) => ({
  id: u.id,
  email: u.email,
  fullName: u.fullName,
  phone: u.phone,
  country: u.country,
  role: u.role,
  emailVerified: u.emailVerified,
  branchId: u.branchId ?? null,
  agencyId: u.agencyId ?? null,
  universityId: u.universityId ?? null,
});

// ------------------------------------------------------------------ roles

export const ROLES = ['SUPER_ADMIN', 'ADMIN', 'BRANCH_MANAGER', 'COUNSELLOR', 'STUDENT', 'PARTNER', 'INSTITUTION'];
/** Everyone who works in the admin. */
export const STAFF = ['SUPER_ADMIN', 'ADMIN', 'BRANCH_MANAGER', 'COUNSELLOR'];
/** Who manages the catalogue, content, users and settings. */
export const ADMINS = ['SUPER_ADMIN', 'ADMIN'];

export const isAdmin = (u) => ADMINS.includes(u?.role);

/**
 * The students a staff member may see. Admins see everyone; branch managers,
 * and counsellors who belong to a branch, see their branch's students.
 */
export function studentScope(user) {
  if (isAdmin(user)) return {};
  if ((user.role === 'BRANCH_MANAGER' || user.role === 'COUNSELLOR') && user.branchId) return { branchId: user.branchId };
  if (user.role === 'BRANCH_MANAGER') return { id: -1 }; // a manager without a branch sees no one yet
  return {};
}

/** Which roles this user may create or edit. */
export function assignableRoles(user) {
  if (user.role === 'SUPER_ADMIN') return ROLES;
  if (user.role === 'ADMIN') return ROLES.filter((r) => r !== 'SUPER_ADMIN');
  if (user.role === 'BRANCH_MANAGER') return ['COUNSELLOR', 'STUDENT'];
  return [];
}

export const signToken = (user) =>
  jwt.sign({ sub: String(user.id), role: user.role }, process.env.JWT_SECRET, { expiresIn: '7d' });

/** Reads the Bearer token and loads the account into req.user. */
export async function requireAuth(req, res, next) {
  const header = req.headers.authorization || '';
  const token = header.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return res.status(401).json({ error: 'Please log in.' });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return res.status(401).json({ error: 'Your session has ended. Please log in again.' });
  }

  const user = await prisma.user.findUnique({ where: { id: Number(payload.sub) } });
  if (!user || !user.active) return res.status(401).json({ error: 'Please log in.' });

  req.user = user;
  req.userId = user.id;
  next();
}

/** Use after requireAuth. Staff pages take ('ADMIN', 'COUNSELLOR'). */
export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: 'You do not have access to this.' });
    }
    next();
  };
}

/** Parses ?page and ?perPage into skip/take, with sane bounds. */
export function pageArgs(query, defaultPerPage = 25) {
  const page = Math.max(1, Number.parseInt(query.page, 10) || 1);
  const perPage = Math.min(100, Math.max(1, Number.parseInt(query.perPage, 10) || defaultPerPage));
  return { page, perPage, skip: (page - 1) * perPage, take: perPage };
}

/** Rejects anything that is not one of the allowed values. */
export function oneOf(value, allowed) {
  const v = String(value ?? '').toUpperCase();
  return allowed.includes(v) ? v : null;
}

export const trimmed = (v, max) => {
  const s = String(v ?? '').trim();
  return s ? s.slice(0, max) : null;
};
