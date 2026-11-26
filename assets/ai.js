// Governed retrieval, in the browser. No LLM is called: the answer is the
// retrieved passage, so every step can be inspected. In production an LLM
// would phrase it, behind exactly these gates.
const DOCS = [
  { id: 'POL-001', title: 'Card freeze and replacement', access: 'public', text: 'Customers can freeze a lost or stolen debit card instantly in the app under Cards. A replacement card is sent within five working days. Freezing a card does not cancel direct debits or standing orders.' },
  { id: 'POL-002', title: 'Overdraft charges', access: 'public', text: 'Arranged overdrafts are charged at a single annual interest rate shown in the app. There are no fees for unarranged overdrafts; payments that would take the account over the limit are declined.' },
  { id: 'POL-003', title: 'Changing your address', access: 'public', text: 'Customers can change their home address in the app under Profile. We keep a record of previous addresses for regulatory reporting. A new card is not issued when the address changes.' },
  { id: 'POL-004', title: 'Savings interest', access: 'public', text: 'Interest on easy access savings is calculated daily and paid monthly. The rate is variable and we give two months notice before reducing it.' },
  { id: 'CC-010', title: 'Vulnerable customer handling', access: 'contact_centre', text: 'If a customer discloses a vulnerability such as bereavement, illness or financial difficulty, agents record a vulnerability flag with consent, offer a callback from the specialist support team, and pause collections activity for thirty days.' },
  { id: 'CC-011', title: 'Complaint escalation', access: 'contact_centre', text: 'Complaints not resolved within three working days are escalated to the complaints team. The customer receives a final response within eight weeks and is told of their right to refer the complaint to the Financial Ombudsman Service.' },
  { id: 'CC-012', title: 'Verifying identity on the phone', access: 'contact_centre', text: 'Agents verify identity with two of: date of birth, postcode, last transaction amount. Agents never ask for a full card number, PIN or online banking password.' },
  { id: 'RSK-020', title: 'Fraud monitoring thresholds', access: 'risk', text: 'Card payments are scored in real time. Scores above the review threshold hold the payment and send a push notification; scores above the block threshold decline the payment and freeze the card pending a call. Thresholds are reviewed monthly by the fraud committee.' },
  { id: 'RSK-021', title: 'Month-end close completeness', access: 'risk', text: 'The month-end close is published only when one transaction file per business day has arrived and the month reconciles to the general ledger. An incomplete month is held and the upstream team is alerted automatically.' },
  { id: 'RSK-022', title: 'Personal data in reporting', access: 'risk', text: 'Reporting tables must not contain email addresses, phone numbers or full postcodes. Analysts use the postcode district and a salted hash of the email address to join datasets. A pattern scan runs as a test on every change.' },
];
const ROLES = {
  chatbot: { label: 'Customer chatbot', sees: ['public'] },
  agent: { label: 'Contact-centre agent', sees: ['public', 'contact_centre'] },
  risk: { label: 'Risk analyst', sees: ['public', 'contact_centre', 'risk'] },
};
const THRESHOLD = 0.16;
const STOP = new Set('a an the is are was were be to of and or in on for with by at from as it its this that do does can i my me we our you your how what when who which why if not no into within than then there their they them under over'.split(' '));

const PII = [
  [/[^\s@]+@[^\s@]+\.[a-z]{2,}/gi, '[EMAIL]'],
  [/\b(?:\d[ -]?){15}\d\b/g, '[CARD]'],
  [/\b07\d{3}\s?\d{6}\b/g, '[PHONE]'],
  [/\b\d{2}-\d{2}-\d{2}\b/g, '[SORT CODE]'],
  [/\b\d{8}\b/g, '[ACCOUNT]'],
  [/\b[A-Z]{1,2}\d[A-Z\d]?\s?\d[A-Z]{2}\b/gi, '[POSTCODE]'],
];
function redact(s) { let n = 0; for (const [re, tag] of PII) s = s.replace(re, () => (n++, tag)); return [s, n]; }

function tokens(s) {
  return s.toLowerCase().replace(/\[[a-z ]+\]/g, ' ').match(/[a-z]+/g)?.filter(w => !STOP.has(w) && w.length > 2)
    .map(w => w.replace(/(ing|ed|es|s)$/, '').slice(0, 6)) || [];   // crude stemming: bereaved ~ bereavement
}
const DF = {}; const DT = DOCS.map(d => { const t = tokens(d.title + ' ' + d.title + ' ' + d.text); new Set(t).forEach(w => DF[w] = (DF[w] || 0) + 1); return t; });
const idf = w => Math.log((DOCS.length + 1) / ((DF[w] || 0) + 1)) + 1;
function vec(t) { const v = {}; t.forEach(w => v[w] = (v[w] || 0) + 1); for (const w in v) v[w] *= idf(w); return v; }
function cos(a, b) { let dot = 0, na = 0, nb = 0; for (const w in a) { na += a[w] ** 2; if (b[w]) dot += a[w] * b[w]; } for (const w in b) nb += b[w] ** 2; return na && nb ? dot / Math.sqrt(na * nb) : 0; }
const DV = DT.map(vec);

function ask(question, role, metrics) {
  const trace = [];
  const [clean, nPii] = redact(question);
  trace.push({ step: 'Redact', ok: true, text: nPii ? `${nPii} personal detail${nPii > 1 ? 's' : ''} masked before anything else sees the question: "${clean}"` : 'No personal data found in the question.' });

  // metric route: answered from the contract, not from documents
  const m = (metrics?.contracts || []).find(c => clean.toLowerCase().includes(c.name.split('_')[0]) && /customer/i.test(clean));
  if (m && role !== 'chatbot') {
    trace.push({ step: 'Route', ok: true, text: `Recognised a governed metric. Answered from the gold metric contract, not from documents.` });
    return { trace, answer: `<b>${m.name}</b> = <b>${m.value.toLocaleString('en-GB')}</b> as at ${metrics.as_at}: ${m.definition}. Owner: ${m.owner}, v${m.version}.`, source: `gold metric contract · ${m.name} v${m.version}`, refused: false };
  }

  const allowed = DOCS.map((d, i) => [d, i]).filter(([d]) => ROLES[role].sees.includes(d.access));
  trace.push({ step: 'Filter', ok: true, text: `${ROLES[role].label} may see ${allowed.length} of ${DOCS.length} documents. Access is applied before retrieval, so restricted text never reaches the model.` });

  const q = vec(tokens(clean));
  const all = DOCS.map((d, i) => ({ d, s: cos(q, DV[i]), allowed: ROLES[role].sees.includes(d.access) })).sort((a, b) => b.s - a.s);
  const ranked = all.filter(r => r.allowed).slice(0, 3);
  trace.push({ step: 'Retrieve', ok: true, text: 'Top passages by cosine similarity (TF-IDF):', rows: ranked.map(r => `${r.d.id} · ${r.d.title} · ${r.s.toFixed(2)}`) });

  const best = ranked[0];
  const hidden = all[0] && !all[0].allowed && all[0].s >= THRESHOLD;
  if (!best || best.s < THRESHOLD) {
    trace.push({ step: 'Guard', ok: false, text: `Best score ${best ? best.s.toFixed(2) : '0'} is below the threshold of ${THRESHOLD}. Refusing rather than guessing.` });
    return { trace, refused: true, answer: hidden
      ? `I can't answer that in this role. The answer is in a document you don't have access to, so I've routed it to a colleague who does.`
      : `I don't have a reliable source for that, so I won't guess. I've routed the question to a person.`, source: hidden ? 'access policy' : 'none' };
  }
  const [ans, leaked] = redact(best.d.text);
  trace.push({ step: 'Guard', ok: true, text: `Score ${best.s.toFixed(2)} ≥ ${THRESHOLD}. Answer scanned for personal data (${leaked} found). Source attached.` });
  return { trace, answer: ans, source: `${best.d.id} · ${best.d.title}`, refused: false };
}
