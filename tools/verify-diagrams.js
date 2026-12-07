// Verifies diagram sources match the workflow model and that rendered PNGs exist.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const wf = JSON.parse(fs.readFileSync(path.join(root, 'workflow', 'workflow.json'), 'utf8'));
const fail = (msg) => { console.error(`FAIL ${msg}`); process.exitCode = 1; };
const read = (name) => {
  const p = path.join(root, 'diagrams', name);
  if (!fs.existsSync(p)) { fail(`missing diagrams/${name}`); return ''; }
  return fs.readFileSync(p, 'utf8');
};

const er = read('er.mmd');
const dfd0 = read('dfd-level0.mmd');
const dfd1 = read('dfd-level1.mmd');
const flow = read('flowchart.mmd');

if (er && !er.trimStart().startsWith('erDiagram')) fail('er.mmd must start with erDiagram');
for (const f of [['dfd-level0.mmd', dfd0], ['dfd-level1.mmd', dfd1], ['flowchart.mmd', flow]]) {
  if (f[1] && !/^(flowchart|graph)\b/.test(f[1].trimStart())) fail(`${f[0]} must start with flowchart or graph`);
}
for (const entity of wf.entities) {
  if (!er.includes(entity)) fail(`er.mmd missing entity ${entity}`);
}
for (const status of wf.statuses) {
  if (!flow.includes(status)) fail(`flowchart.mmd missing status ${status}`);
}
const decisions = (flow.match(/\{/g) || []).length;
if (decisions < 12) fail(`flowchart.mmd has ${decisions} decision nodes (expected >= 12)`);
for (const name of ['er', 'dfd-level0', 'dfd-level1', 'flowchart']) {
  const p = path.join(root, 'diagrams', 'png', `${name}.png`);
  if (!fs.existsSync(p)) { fail(`missing diagrams/png/${name}.png`); continue; }
  const sig = fs.readFileSync(p).subarray(0, 8).toString('hex');
  if (sig !== '89504e470d0a1a0a') fail(`${name}.png is not a PNG (signature ${sig})`);
}

if (process.exitCode) { console.error('diagram check FAILED'); process.exit(1); }
console.log('diagram check PASS');
