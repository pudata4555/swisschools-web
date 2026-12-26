// Programme names that came through the import damaged. The database is
// corrected by scripts/fix-programme-names.js; this keeps the public pages
// right in the meantime and catches any that arrive the same way later.

const KNOWN = new Map([
  ['(MBA) in Global Impact', 'Master of Business Administration (MBA) in Global Impact'],
]);

export function fixName(name) {
  if (!name) return name;
  const trimmed = String(name).replace(/^[\s?\uFFFD\uFEFF\u200B]+(?=\p{L})/u, '').trim();
  return KNOWN.get(trimmed) ?? trimmed;
}
