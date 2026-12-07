// Verifies the workflow source of truth against the design spec.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const specPath = path.join(root, 'workflow', 'workflow.json');
const expectedStatuses = [
  'Draft', 'Submitted', 'Manager Approval', 'IT Review', 'Reserved',
  'On Hold', 'Handed Over', 'Closed', 'Rejected', 'Cancelled', 'Returned',
];

if (!fs.existsSync(specPath)) {
  console.error('FAIL missing workflow/workflow.json');
  process.exit(1);
}

const wf = JSON.parse(fs.readFileSync(specPath, 'utf8'));
const fail = (msg) => { console.error(`FAIL ${msg}`); process.exitCode = 1; };

if (!Array.isArray(wf.statuses) || wf.statuses.length !== 11) fail(`statuses.length=${wf.statuses && wf.statuses.length} (expected 11)`);
if (!Array.isArray(wf.transitions) || wf.transitions.length !== 12) fail(`transitions.length=${wf.transitions && wf.transitions.length} (expected 12)`);
if (!Array.isArray(wf.entities) || wf.entities.length !== 12) fail(`entities.length=${wf.entities && wf.entities.length} (expected 12)`);

for (const s of expectedStatuses) {
  if (!wf.statuses.includes(s)) fail(`missing status: ${s}`);
}

const edges = [
  ['Submit', 'Draft', 'Submitted'],
  ['Route to manager', 'Submitted', 'Manager Approval'],
  ['Approve', 'Manager Approval', 'IT Review'],
  ['Reject', 'Manager Approval', 'Rejected'],
  ['Return asset', 'Closed', 'Returned'],
];
for (const [name, from, to] of edges) {
  const t = (wf.transitions || []).find((x) => x.name === name);
  if (!t) { fail(`missing transition: ${name}`); continue; }
  const froms = Array.isArray(t.from) ? t.from : [t.from];
  if (!froms.includes(from) || t.to !== to) fail(`wrong route for ${name}: ${JSON.stringify(t.from)} -> ${t.to}`);
}
for (const t of wf.transitions || []) {
  const froms = Array.isArray(t.from) ? t.from : [t.from];
  for (const s of [...froms, t.to]) {
    if (!wf.statuses.includes(s)) fail(`transition ${t.name} uses unknown status ${s}`);
  }
}

if (process.exitCode) {
  console.error('workflow check FAILED');
  process.exit(1);
}
console.log('workflow check PASS');
