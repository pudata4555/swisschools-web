// Proves each role reaches what it should and nothing else. Creates temporary
// accounts (one per role), a test branch and agency, calls the API as each,
// prints a pass/fail line per check, then deletes everything it created.
//   node src/scripts/role-check.js
import 'dotenv/config';
import { prisma } from '../prisma.js';
import { signToken } from '../middleware.js';
import { routeLead } from '../lead-routing.js';

const BASE = `http://127.0.0.1:${process.env.PORT || 4300}`;
const stamp = Date.now().toString(36);
const made = { users: [], edits: [] };
let fails = 0;

const call = async (user, method, path, body) => {
  const r = await fetch(BASE + path, {
    method,
    headers: { 'Content-Type': 'application/json', ...(user ? { Authorization: `Bearer ${signToken(user)}` } : {}) },
    body: body ? JSON.stringify(body) : undefined,
  });
  let data = null;
  try { data = await r.json(); } catch { /* empty */ }
  return { status: r.status, data };
};
const upload = async (user, path, kind) => {
  const form = new FormData();
  form.append('kind', kind);
  form.append('file', new Blob(['%PDF-1.4\n% role check\n'], { type: 'application/pdf' }), 'zz-role-check.pdf');
  const r = await fetch(BASE + path, { method: 'POST', headers: { Authorization: `Bearer ${signToken(user)}` }, body: form });
  let data = null;
  try { data = await r.json(); } catch { /* empty */ }
  return { status: r.status, data };
};
const fileStatus = async (user, id) =>
  (await fetch(`${BASE}/api/documents/${id}/file`, { headers: { Authorization: `Bearer ${signToken(user)}` } })).status;
const check = (label, ok, detail = '') => {
  if (!ok) fails += 1;
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${label}${detail ? `  (${detail})` : ''}`);
};

const branch = await prisma.branch.create({ data: { name: `ZZ test branch ${stamp}` } });
const agency = await prisma.partnerAgency.create({ data: { name: `ZZ test agency ${stamp}`, slug: `zz-test-agency-${stamp}` } });
const uni = await prisma.university.findFirst({ where: { active: true }, orderBy: { id: 'asc' } });
const mk = async (role, extra = {}) => {
  const u = await prisma.user.create({
    data: { email: `zz-${role.toLowerCase()}-${made.users.length}-${stamp}@test.invalid`, fullName: `ZZ ${role}`, role, passwordHash: 'x', emailVerified: true, ...extra },
  });
  made.users.push(u.id);
  return u;
};

try {
  const sup = await mk('SUPER_ADMIN');
  const adm = await mk('ADMIN');
  const mgr = await mk('BRANCH_MANAGER', { branchId: branch.id });
  const cns = await mk('COUNSELLOR', { branchId: branch.id });
  const stuIn = await mk('STUDENT', { branchId: branch.id });
  const stuOut = await mk('STUDENT');
  const par = await mk('PARTNER', { agencyId: agency.id });
  const ins = await mk('INSTITUTION', { universityId: uni.id });

  // Public
  const pub = await call(null, 'GET', '/api/content/services');
  check('public: services list', pub.status === 200 && pub.data.items.length > 0, `${pub.data?.items?.length} services`);
  check('public: scholarships list', (await call(null, 'GET', '/api/content/scholarships')).status === 200);
  check('public: cannot list branches', (await call(null, 'GET', '/api/content/branches')).status === 404);

  // Students, partners and institutions stay out of the admin
  for (const [name, u] of [['student', stuIn], ['partner', par], ['institution', ins]]) {
    check(`${name}: admin dashboard refused`, (await call(u, 'GET', '/api/admin/summary')).status === 403);
  }
  // Staff
  for (const [name, u] of [['super admin', sup], ['admin', adm], ['branch manager', mgr], ['counsellor', cns]]) {
    check(`${name}: admin dashboard`, (await call(u, 'GET', '/api/admin/summary')).status === 200);
  }
  check('counsellor: users refused', (await call(cns, 'GET', '/api/admin/users')).status === 403);
  check('counsellor: content refused', (await call(cns, 'GET', '/api/admin/content/blogs')).status === 403);
  check('branch manager: content refused', (await call(mgr, 'GET', '/api/admin/content/branches')).status === 403);
  check('admin: content', (await call(adm, 'GET', '/api/admin/content/blogs')).status === 200);

  const mUsers = await call(mgr, 'GET', '/api/admin/users');
  check('branch manager: users of own branch only', mUsers.status === 200 && mUsers.data.items.every((u) => u.branchId === branch.id), `${mUsers.data?.items?.length} accounts`);
  check('branch manager: can give counsellor and student only', JSON.stringify(mUsers.data?.assignable) === JSON.stringify(['COUNSELLOR', 'STUDENT']));
  const mStud = await call(mgr, 'GET', '/api/admin/students?perPage=100');
  check('branch manager: sees own branch student', mStud.data.items.some((s) => s.id === stuIn.id));
  check('branch manager: does not see other students', !mStud.data.items.some((s) => s.id === stuOut.id));
  check('counsellor in branch: other student refused', (await call(cns, 'GET', `/api/admin/students/${stuOut.id}`)).status === 404);
  check('admin: sees any student', (await call(adm, 'GET', `/api/admin/students/${stuOut.id}`)).status === 200);

  const aSup = await call(adm, 'POST', '/api/admin/users', { email: `zz-x-${stamp}@test.invalid`, fullName: 'ZZ X', role: 'SUPER_ADMIN', password: 'Testpass123' });
  check('admin: cannot create a super admin', aSup.status === 400);
  const editSup = await call(adm, 'PATCH', `/api/admin/users/${sup.id}`, { fullName: 'Changed' });
  check('admin: cannot edit a super admin', editSup.status === 403);
  const sAdm = await call(sup, 'POST', '/api/admin/users', { email: `zz-newadmin-${stamp}@test.invalid`, fullName: 'ZZ New admin', role: 'ADMIN', password: 'Testpass123' });
  check('super admin: creates an admin', sAdm.status === 201);
  if (sAdm.data?.user?.id) made.users.push(sAdm.data.user.id);
  const mAdm = await call(mgr, 'POST', '/api/admin/users', { email: `zz-mgradmin-${stamp}@test.invalid`, fullName: 'ZZ', role: 'ADMIN', password: 'Testpass123' });
  check('branch manager: cannot create an admin', mAdm.status === 400);

  // Partner
  check('partner: portal summary', (await call(par, 'GET', '/api/partner/summary')).status === 200);
  check('partner: institution portal refused', (await call(par, 'GET', '/api/institution/profile')).status === 403);
  const ps = await call(par, 'POST', '/api/partner/students', { fullName: 'ZZ Agent Student', email: `zz-agentstudent-${stamp}@test.invalid`, password: 'Testpass123' });
  check('partner: registers a student', ps.status === 201);
  if (ps.data?.student?.id) made.users.push(ps.data.student.id);
  check('partner: cannot open another student', (await call(par, 'GET', `/api/partner/students/${stuOut.id}`)).status === 404);
  const prog = await prisma.programme.findFirst({ where: { active: true, universityId: uni.id } });
  if (ps.data?.student?.id && prog) {
    const pa = await call(par, 'POST', '/api/partner/applications', { studentId: ps.data.student.id, programmeId: prog.id, intake: 'Autumn 2027' });
    check('partner: applies for their student', pa.status === 201, pa.data?.application?.reference);

    // Institution sees and decides on it
    const ia = await call(ins, 'GET', '/api/institution/applications');
    const mine = ia.data?.items?.find((a) => a.id === pa.data?.application?.id);
    check('institution: sees the application to its programme', Boolean(mine));
    const dec = await call(ins, 'PATCH', `/api/institution/applications/${pa.data.application.id}`, { status: 'UNDER_REVIEW', message: 'Role check' });
    check('institution: records a decision', dec.status === 200 && dec.data.application.status === 'UNDER_REVIEW');

    // Documents sent by the partner
    const up = await upload(par, `/api/partner/students/${ps.data.student.id}/documents`, 'PASSPORT');
    check('partner: uploads a document for their student', up.status === 201 && up.data?.document?.uploadedBy?.id === par.id, `status ${up.status}`);
    const docId = up.data?.document?.id;
    check('partner: cannot upload for another student', (await upload(par, `/api/partner/students/${stuOut.id}/documents`, 'PASSPORT')).status === 404);
    if (docId) {
      check('partner: opens it', (await fileStatus(par, docId)) === 200);
      check('admin: opens it', (await fileStatus(adm, docId)) === 200);
      check('institution: opens it (student applied there)', (await fileStatus(ins, docId)) === 200);
      check('another student: refused', (await fileStatus(stuOut, docId)) === 403);
      check('counsellor of another branch: refused', (await fileStatus(cns, docId)) === 403);
      const det = await call(ins, 'GET', `/api/institution/applications/${pa.data.application.id}`);
      check('institution: sees it on the application', det.data?.application?.documents?.some((d) => d.id === docId));
      check('institution: cannot remove it', (await call(ins, 'DELETE', `/api/documents/${docId}`)).status === 403);
      check('partner: removes it while pending', (await call(par, 'DELETE', `/api/documents/${docId}`)).status === 200);
    }
  }

  // Leads: routed by city to the branch, given to its counsellor, seen by branch staff only
  await prisma.branch.update({ where: { id: branch.id }, data: { areas: `Zztestville${stamp}`, autoAssign: true } });
  const lead = await prisma.enquiry.create({ data: { name: 'ZZ Lead', email: `zz-lead-${stamp}@test.invalid`, source: 'contact', city: `zztestville${stamp}, Somewhere`, country: 'India' } });
  const routed = await routeLead(lead.id);
  check('routing: lead goes to the branch listing its city', routed.branch?.id === branch.id);
  check('routing: and to the branch counsellor', routed.owner?.id === cns.id);
  check('branch manager: sees the branch lead', (await call(mgr, 'GET', `/api/admin/enquiries/${lead.id}`)).status === 200);
  check('admin: sees the branch lead', (await call(adm, 'GET', `/api/admin/enquiries/${lead.id}`)).status === 200);
  const stray = await prisma.enquiry.create({ data: { name: 'ZZ Stray', email: `zz-stray-${stamp}@test.invalid`, source: 'contact' } });
  check('branch manager: lead outside the branch refused', (await call(mgr, 'GET', `/api/admin/enquiries/${stray.id}`)).status === 404);
  const mList = await call(mgr, 'GET', '/api/admin/enquiries?perPage=100');
  check('branch manager: lead list is the branch only', mList.status === 200 && mList.data.items.every((l) => l.branch?.id === branch.id || l.owner?.id === mgr.id));
  check('counsellor: cannot hand a lead outside the branch', (await call(cns, 'PATCH', `/api/admin/enquiries/${lead.id}`, { ownerId: adm.id })).status === 400);
  check('counsellor: cannot move a lead to another branch', (await call(cns, 'PATCH', `/api/admin/enquiries/${lead.id}`, { branchId: null })).status === 403);
  check('institution: partner portal refused', (await call(ins, 'GET', '/api/partner/summary')).status === 403);
  const ie = await call(ins, 'POST', '/api/institution/edits', { entity: 'UNIVERSITY', data: { ranking: 'Role check' } });
  check('institution: proposes a page change', ie.status === 201);
  if (ie.data?.edit?.id) made.edits.push(ie.data.edit.id);
  const ap = await call(adm, 'GET', '/api/admin/approvals');
  check('admin: sees it waiting for approval', ap.data?.edits?.some((e) => e.id === ie.data?.edit?.id));
  check('counsellor: approvals refused', (await call(cns, 'GET', '/api/admin/approvals')).status === 403);
  const rj = await call(adm, 'POST', `/api/admin/approvals/${ie.data?.edit?.id}/reject`, { note: 'Role check' });
  check('admin: rejects it (nothing published)', rj.status === 200);
} finally {
  // Clean up everything this run created.
  await prisma.enquiry.deleteMany({ where: { email: { endsWith: `${stamp}@test.invalid` } } });
  await prisma.contentEdit.deleteMany({ where: { OR: [{ id: { in: made.edits } }, { submittedById: { in: made.users } }] } });
  await prisma.application.deleteMany({ where: { studentId: { in: made.users } } });
  await prisma.user.deleteMany({ where: { id: { in: made.users } } });
  await prisma.user.deleteMany({ where: { email: { endsWith: `${stamp}@test.invalid` } } });
  await prisma.branch.delete({ where: { id: branch.id } });
  await prisma.partnerAgency.delete({ where: { id: agency.id } });
  console.log(`\n${fails === 0 ? 'ALL CHECKS PASSED' : `${fails} CHECK(S) FAILED`}; test accounts removed.`);
  await prisma.$disconnect();
}
