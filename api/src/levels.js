// The level a programme's own name states, when it states one.
// "BA in …", "Bachelor of …" → Bachelor; "MSc …", "Master of …" → Masters;
// any MBA → MBA; "PhD …", "Doctoral …" → Doctorate. Null when the name is silent.

export function levelFromName(name) {
  const s = String(name || '').replace(/^[^A-Za-z]+/, '');
  if (/\bMBA\b|Master of Business Administration|\bEMBA\b/i.test(s)) return 'MBA';
  if (/^(PhD|Ph\.D|Doctor|Doctoral|Doctorate|DBA|MD-PhD)\b/i.test(s)) return 'Doctorate';
  if (/^(Master|Masters|Master's|MSc|M\.Sc|MA|M\.A\.|MAS|LLM|LL\.M|MEng|MFA|MPA|MPP|Executive Master|Specialised Master|Specialized Master)\b/i.test(s)) return 'Masters';
  if (/^(Bachelor|Bachelors|Bachelor's|BSc|B\.Sc|BA|B\.A\.|BBA|BEng|BFA|BS)\b/i.test(s)) return 'Bachelor';
  return null;
}

export function levelKey(raw) {
  const l = String(raw || '').toLowerCase();
  if (/phd|doctor/.test(l)) return 'Doctorate';
  if (/mba/.test(l)) return 'MBA';
  if (/master/.test(l)) return 'Masters';
  if (/bachelor/.test(l)) return 'Bachelor';
  return null;
}
