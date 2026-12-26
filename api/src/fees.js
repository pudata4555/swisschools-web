// Tuition from the programme write-ups.
//
// Most programmes carry their fee only inside `details` (the content imported
// from the university documents), written out in words: "Approximately CHF 730
// per semester", "CHF 35,000–38,000 per year (subject to …)". This reads the
// amount, an upper bound when a range is given, and the period, so listings
// can show a fee instead of "on request". Nothing here writes to the database.

const SKIP_LABEL = /\b(application|deposit|registration|enrol?ment fee|admin(istrative)?|insurance|accommodation|living|housing|visa|exam(ination)?|late fee|late application|semester contribution|student union|uniform|materials?|books?|food|transport|personal)\b/i;
const NUMBER = String.raw`\d{1,3}(?:[,'’\u2009 ]\d{3})+|\d+`;
const MONEY = new RegExp(
  String.raw`(CHF|Fr\.|SFr\.?|EUR|€|USD|\$)\s?(${NUMBER})(?:[.,]\d{2})?(?:\s*(?:–|—|-|to)\s*(?:CHF|EUR|€|USD|\$)?\s?(${NUMBER})(?:[.,]\d{2})?)?`,
  'i',
);

const toNumber = (s) => Number(String(s).replace(/[^\d]/g, ''));

function periodIn(text) {
  const t = text.toLowerCase();
  // A whole-programme figure first: "entire 3-year programme" is not "per year".
  if (/entire|complete|whole|total|full programme|full program|per programme|per program|programme fee|program fee|for the programme|for the program/.test(t)) return 'programme';
  if (/semester|per term|each term|\/ ?sem\b/.test(t)) return 'semester';
  if (/per year|a year|per annum|annual fee|annual tuition|annually|yearly|per academic year|each academic year|\/ ?year|each year/.test(t)) return 'year';
  return null;
}

function currencyOf(sym) {
  const s = sym.toUpperCase();
  if (s.startsWith('EUR') || s === '€') return 'EUR';
  if (s.startsWith('USD') || s === '$') return 'USD';
  return 'CHF';
}

/** Read the tuition figure out of a sentence, skipping application fees and the like, or null. */
function feeIn(text) {
  const all = new RegExp(MONEY.source, 'gi');
  let m;
  while ((m = all.exec(text))) {
    const amount = toNumber(m[2]);
    const max = m[3] ? toNumber(m[3]) : null;
    const before = text.slice(Math.max(0, m.index - 40), m.index);
    const after = text.slice(m.index, m.index + m[0].length + 60);
    const near = text.slice(m.index, m.index + m[0].length + 25);
    if (!(amount >= 100) || amount > 300000) continue;
    if (/per month|monthly/i.test(after)) continue; // a living cost, not tuition
    if (SKIP_LABEL.test(near) || /(application|late|deposit|registration|enrol?ment)\s*(fee)?\s*(of\s*)?$/i.test(before)) continue;
    return { amount, max: max && max > amount ? max : null, currency: currencyOf(m[1]), period: periodIn(after) || periodIn(text) };
  }
  return null;
}

/** The tuition fee in a programme's details JSON, or null. */
export function feeFromDetails(detailsJson) {
  if (!detailsJson) return null;
  let d;
  try {
    d = typeof detailsJson === 'string' ? JSON.parse(detailsJson) : detailsJson;
  } catch {
    return null;
  }
  const t = d?.tuition;
  if (!t) return null;

  const pairs = Array.isArray(t.fees) ? t.fees : [];
  // Labelled tuition lines first, then any line that is not another kind of fee.
  const ordered = [
    ...pairs.filter((p) => /tuition|all students|international|non-eu|semester fee|annual fee|programme fee|program fee/i.test(p?.label || '')),
    ...pairs.filter((p) => !SKIP_LABEL.test(p?.label || '')),
  ];
  for (const p of ordered) {
    const fee = feeIn(`${p?.label || ''}: ${p?.value || ''}`);
    if (fee) return fee;
  }
  for (const text of [t.total, t.note]) {
    if (typeof text === 'string' && /tuition|fee/i.test(text)) {
      const fee = feeIn(text);
      if (fee) return fee;
    }
  }
  return null;
}

import { internationalFee } from './university-fees.js';
import { levelKey } from './levels.js';

/** Fill a programme's tuition from its details when the columns are empty or lack a period. */
export function withFee(programme, detailsJson) {
  const fee = feeFromDetails(detailsJson);
  const out = { ...programme, tuitionMax: null };
  if (programme.tuitionAmount == null) {
    if (fee) {
      out.tuitionAmount = fee.amount;
      out.tuitionMax = fee.max;
      out.tuitionCurrency = fee.currency;
      out.tuitionPeriod = fee.period;
    }
  } else if (!programme.tuitionPeriod && fee?.period && Number(programme.tuitionAmount) === fee.amount) {
    out.tuitionPeriod = fee.period;
  }

  // Public institutions: show what an international student pays.
  const own = out.tuitionAmount == null ? null : { amount: out.tuitionAmount, period: out.tuitionPeriod };
  const intl = internationalFee(programme.university?.slug, levelKey(programme.level), own);
  if (intl) {
    out.tuitionAmount = intl.amount;
    out.tuitionMax = intl.max;
    out.tuitionCurrency = intl.currency;
    out.tuitionPeriod = intl.period;
    out.tuitionBasis = 'international';
  }
  return out;
}
