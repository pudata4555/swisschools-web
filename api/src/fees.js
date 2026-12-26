// Tuition from the programme write-ups.
//
// Most programmes carry their fee only inside `details` (the content imported
// from the university documents), written out in words: "Approximately CHF 730
// per semester", "CHF 35,000–38,000 per year (subject to …)". This reads the
// amount, an upper bound when a range is given, and the period, so listings
// can show a fee instead of "on request". Nothing here writes to the database.

const SKIP_LABEL = /application|deposit|registration|enrol?ment fee|admin|insurance|accommodation|living|housing|visa|exam|late|semester contribution|student union|uniform|material|book|food|transport|personal/i;
const NUMBER = String.raw`\d{1,3}(?:[,'’\u2009 ]\d{3})+|\d+`;
const MONEY = new RegExp(
  String.raw`(CHF|Fr\.|SFr\.?|EUR|€|USD|\$)\s?(${NUMBER})(?:[.,]\d{2})?(?:\s*(?:–|—|-|to)\s*(?:CHF|EUR|€|USD|\$)?\s?(${NUMBER})(?:[.,]\d{2})?)?`,
  'i',
);

const toNumber = (s) => Number(String(s).replace(/[^\d]/g, ''));

function periodIn(text) {
  const t = text.toLowerCase();
  if (/semester|per term|each term|\/ ?sem\b/.test(t)) return 'semester';
  if (/per year|a year|per annum|annual|yearly|academic year|\/ ?year|per academic|each year/.test(t)) return 'year';
  if (/per month|monthly/.test(t)) return null; // a monthly figure is a living cost, not tuition
  if (/total|whole programme|entire programme|full programme|per programme|per program|programme fee|for the programme/.test(t)) return 'programme';
  return null;
}

function currencyOf(sym) {
  const s = sym.toUpperCase();
  if (s.startsWith('EUR') || s === '€') return 'EUR';
  if (s.startsWith('USD') || s === '$') return 'USD';
  return 'CHF';
}

/** Read one fee out of a sentence, or null. */
function feeIn(text) {
  const m = MONEY.exec(text);
  if (!m) return null;
  const amount = toNumber(m[2]);
  const max = m[3] ? toNumber(m[3]) : null;
  if (!(amount >= 100) || amount > 300000) return null;
  // Read the period from the words right after the figure, then the whole line.
  const after = text.slice(m.index, m.index + m[0].length + 60);
  const period = periodIn(after) || periodIn(text);
  if (/per month|monthly/i.test(after)) return null;
  return { amount, max: max && max > amount ? max : null, currency: currencyOf(m[1]), period };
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
  return out;
}
