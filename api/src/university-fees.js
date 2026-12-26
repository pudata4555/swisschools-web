// Standard tuition for international students at Swiss public institutions.
//
// Most public universities now charge students who come to Switzerland to
// study more than Swiss residents, and the programme write-ups mostly quote
// the resident rate. This table is what a student from India pays, from each
// institution's official fee page (checked 26 December 2026). It applies to
// Bachelor's and Master's programmes (and doctorates where listed); a
// programme whose own fee is higher keeps its own. MBAs keep their own fee.
//
// amounts are CHF per semester unless period says otherwise.

export const FEES_CHECKED = '26 December 2026';

export const UNIVERSITY_FEES = {
  // ETH Board: the CHF 730 tuition fee is tripled for foreign students who move to Switzerland to study.
  'eth-zurich-swiss-federal-institute-of-technology': { bachelor: 2190, masters: 2190 },
  'ecole-polytechnique-federale-de-lausanne-epfl': { bachelor: 2190, masters: 2190 },
  // CHF 720 plus a foreign-student surcharge of 500 (Bachelor) or 100 (Master, PhD); PhD base 150.
  'university-of-zurich-uzh': { bachelor: 1220, masters: 820, doctorate: 250 },
  // Foreign nationals, from autumn semester 2026.
  'university-of-st-gallen': { bachelor: 3343.5, masters: 3557.5, doctorate: 1150.5 },
  // CHF 850 plus a 1,700 supplement for students who came to Switzerland to study, from autumn 2026.
  'university-of-bern': { bachelor: 2550, masters: 2550 },
  'bern-university-of-applied-sciences': { bachelor: 2550, masters: 2550 },
  // CHF 720 plus 500 for students without Swiss residence.
  'zhaw-zurich-university-of-applied-sciences': { bachelor: 1220, masters: 1220 },
  'university-of-applied-sciences-and-arts-western-switzerland-hes-so': { bachelor: 1050, masters: 1050 },
  'university-of-applied-sciences-of-eastern-switzerland-ost': { bachelor: 1500, masters: 1500 },
  // CHF 800 base; schools charge international students up to about 1,500.
  'lucerne-university-of-applied-sciences-and-arts-hslu': { bachelor: 800, masters: 800, max: 1500 },
  // 725 semester fee + 300 for educational foreigners + 70 exams + 20 SOL.
  'university-of-lucerne': { bachelor: 1110, masters: 1110 },
  // New enrolments from 2027/28.
  'universita-della-svizzera-italiana-usi-lugano': { bachelor: 5000, masters: 5000 },
  // Master's, non-residents.
  'graduate-institute-of-international-and-development-studies-iheid': { masters: 8000, period: 'year' },
  // Same fee for all students.
  'university-of-basel': { bachelor: 850, masters: 850 },
  'university-of-geneva': { bachelor: 500, masters: 500 },
  'university-of-lausanne': { bachelor: 580, masters: 580 },
};

const perSemester = (amount, period) => (period === 'year' ? amount / 2 : amount);

/** The institution's international fees: the admin-edited record first, this table as the fallback. */
export function feeRow(uni) {
  if (!uni) return null;
  const has = ['intlFeeBachelor', 'intlFeeMaster', 'intlFeeDoctorate'].some((k) => uni[k] != null);
  if (has) {
    const n = (v) => (v == null ? undefined : Number(v));
    return {
      bachelor: n(uni.intlFeeBachelor), masters: n(uni.intlFeeMaster), doctorate: n(uni.intlFeeDoctorate),
      max: n(uni.intlFeeMax), period: uni.intlFeePeriod || 'semester',
    };
  }
  return UNIVERSITY_FEES[uni.slug] || null;
}

/** The fee a programme should show: its own when higher or specialised, else the institution's international fee. */
export function internationalFee(uni, level, own) {
  const row = typeof uni === 'string' ? UNIVERSITY_FEES[uni] : feeRow(uni);
  const key = level === 'Bachelor' ? 'bachelor' : level === 'Masters' ? 'masters' : level === 'Doctorate' ? 'doctorate' : null;
  const amount = row && key ? row[key] : undefined;
  if (amount == null) return null;
  const period = row.period || 'semester';
  if (own && own.amount != null) {
    if (own.period === 'programme') return null; // a programme-specific total: keep it
    const ownSem = own.period ? perSemester(Number(own.amount), own.period) : Number(own.amount);
    if (ownSem > perSemester(amount, period)) return null; // a dearer, specialised programme: keep it
  }
  return { amount, max: row.max ?? null, currency: 'CHF', period, basis: 'international' };
}
