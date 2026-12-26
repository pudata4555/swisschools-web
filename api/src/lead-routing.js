// Sends a new enquiry to a branch, and within the branch to a counsellor.
//
// Branch: each branch lists its areas, one city, state or country per line.
// The student's city is matched first, then the state that city is in, then
// their country, so a "Mumbai" branch wins over a "Maharashtra" branch, which
// wins over an "India" branch. Nothing matched: the default branch. No default:
// the lead stays unassigned for the admins, as before branches existed.
//
// Counsellor: when the branch has auto-assign on, the active counsellor in the
// branch with the fewest open leads gets it. No counsellors: it waits for the
// branch manager to hand it out.

import { prisma } from './prisma.js';

export const OPEN_STAGES = ['NEW', 'CONTACTED', 'QUALIFIED', 'COUNSELLING', 'APPLYING'];

const norm = (s) =>
  String(s || '')
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z]+/g, ' ')
    .trim();

// The cities students most often write, with their state, so a branch can list
// a state rather than every city in it. Old and new names both listed.
const STATE_OF = {};
const CITIES = {
  maharashtra: 'mumbai bombay pune nagpur nashik thane navi mumbai aurangabad kolhapur solapur',
  karnataka: 'bengaluru bangalore mysuru mysore mangaluru mangalore hubli belagavi',
  'tamil nadu': 'chennai madras coimbatore madurai tiruchirappalli trichy salem vellore',
  telangana: 'hyderabad secunderabad warangal',
  'andhra pradesh': 'visakhapatnam vizag vijayawada guntur tirupati nellore',
  kerala: 'kochi cochin thiruvananthapuram trivandrum kozhikode calicut thrissur',
  delhi: 'delhi new delhi',
  haryana: 'gurugram gurgaon faridabad panipat ambala',
  'uttar pradesh': 'noida greater noida lucknow kanpur ghaziabad agra varanasi prayagraj allahabad meerut',
  punjab: 'chandigarh ludhiana amritsar jalandhar mohali patiala',
  gujarat: 'ahmedabad surat vadodara baroda rajkot gandhinagar',
  rajasthan: 'jaipur jodhpur udaipur kota ajmer',
  'west bengal': 'kolkata calcutta howrah durgapur siliguri',
  'madhya pradesh': 'indore bhopal jabalpur gwalior',
  bihar: 'patna gaya',
  odisha: 'bhubaneswar cuttack',
  assam: 'guwahati',
  jharkhand: 'ranchi jamshedpur',
  uttarakhand: 'dehradun haridwar',
  goa: 'panaji margao',
};
for (const [state, list] of Object.entries(CITIES)) {
  for (const city of list.split(' ')) STATE_OF[city] = state;
}
Object.assign(STATE_OF, { 'new delhi': 'delhi', 'navi mumbai': 'maharashtra', 'greater noida': 'uttar pradesh' });
// The halves of two-word names are not cities on their own.
delete STATE_OF.navi;
delete STATE_OF.greater;
delete STATE_OF.new;

const areasOf = (branch) =>
  String(branch.areas || '')
    .split(/[\n,;]+/)
    .map(norm)
    .filter(Boolean);

/** Picks the branch for a city and country. Returns { branch, why } or null. */
export async function pickBranch({ city, country }) {
  const branches = await prisma.branch.findMany({ where: { active: true }, orderBy: { id: 'asc' } });
  if (!branches.length) return null;
  // "Pune, Maharashtra" is two places: try each part as a city, then as a state.
  const parts = String(city || '').split(/[,/]+/).map(norm).filter(Boolean);
  const states = [...new Set(parts.map((p) => STATE_OF[p] || p))];
  const k = norm(country);

  const tries = [
    ...parts.map((p) => [p, `city ${p}`]),
    ...states.map((st) => [st, `state ${st}`]),
    ...(k ? [[k, `country ${country}`]] : []),
  ];
  for (const [value, why] of tries) {
    const hit = branches.find((b) => areasOf(b).includes(value));
    if (hit) return { branch: hit, why: `matched ${why}` };
  }
  const fallback = branches.find((b) => b.isDefault);
  return fallback ? { branch: fallback, why: 'default branch' } : null;
}

/** The active counsellor in a branch with the fewest open leads. */
export async function pickCounsellor(branchId) {
  const people = await prisma.user.findMany({
    where: { branchId, role: 'COUNSELLOR', active: true },
    select: { id: true, fullName: true },
    orderBy: { id: 'asc' },
  });
  if (!people.length) return null;
  const load = await prisma.enquiry.groupBy({
    by: ['ownerId'],
    where: { ownerId: { in: people.map((p) => p.id) }, stage: { in: OPEN_STAGES } },
    _count: { _all: true },
  });
  const count = Object.fromEntries(load.map((r) => [r.ownerId, r._count._all]));
  return people.reduce((best, p) => ((count[p.id] ?? 0) < (count[best.id] ?? 0) ? p : best), people[0]);
}

/**
 * Routes one enquiry that has no branch yet. Writes the branch and owner and a
 * lead event saying why, so nobody has to guess how it got there.
 * Returns { branch, owner } (either may be null).
 */
export async function routeLead(enquiryId) {
  const lead = await prisma.enquiry.findUnique({
    where: { id: enquiryId },
    select: { id: true, city: true, country: true, branchId: true, ownerId: true },
  });
  if (!lead || lead.branchId) return { branch: null, owner: null };

  const picked = await pickBranch(lead);
  if (!picked) return { branch: null, owner: null };
  const { branch, why } = picked;

  const owner = !lead.ownerId && branch.autoAssign ? await pickCounsellor(branch.id) : null;
  await prisma.enquiry.update({
    where: { id: lead.id },
    data: { branchId: branch.id, ...(owner ? { ownerId: owner.id } : {}) },
  });
  await prisma.leadEvent.createMany({
    data: [
      { enquiryId: lead.id, kind: 'routed', detail: `To ${branch.name} (${why}).` },
      ...(owner ? [{ enquiryId: lead.id, kind: 'assigned', detail: `to ${owner.fullName} (automatic: fewest open leads in ${branch.name})` }] : []),
    ],
  });
  return { branch, owner };
}

/** Which leads a staff member sees. Admins: all. Others: their branch and their own. */
export function leadScope(user) {
  if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') return {};
  if (user.branchId) return { OR: [{ branchId: user.branchId }, { ownerId: user.id }] };
  // Without a branch: a counsellor keeps the old view of leads no branch has
  // claimed, plus their own; a manager without a branch sees only their own.
  if (user.role === 'COUNSELLOR') return { OR: [{ ownerId: user.id }, { branchId: null }] };
  return { ownerId: user.id };
}
