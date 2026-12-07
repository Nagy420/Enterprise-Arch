// Verifies the Postman collection structure, examples and test scripts.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const p = path.join(root, 'postman', 'Asset-Request-Portal.postman_collection.json');
const fail = (msg) => { console.error(`FAIL ${msg}`); process.exitCode = 1; };

if (process.argv.includes('--evidence')) {
  const dir = path.join(root, 'evidence', 'postman');
  const pngs = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => f.endsWith('.png')) : [];
  if (pngs.length < 6) fail(`expected >= 6 evidence screenshots, found ${pngs.length}`);
  for (const f of pngs) {
    const sig = fs.readFileSync(path.join(dir, f)).subarray(0, 8).toString('hex');
    if (sig !== '89504e470d0a1a0a') fail(`${f} is not a PNG`);
  }
  const notes = path.join(root, 'evidence', 'README.md');
  if (!fs.existsSync(notes)) fail('missing evidence/README.md');
  else {
    const text = fs.readFileSync(notes, 'utf8');
    if (!text.includes('https://')) fail('evidence/README.md has no mock URL');
    if (!/mock|pstmn|postman/i.test(text)) fail('evidence/README.md does not identify the mock');
  }
  if (process.exitCode) { console.error('evidence check FAILED'); process.exit(1); }
  console.log('evidence check PASS');
  process.exit(0);
}

if (!fs.existsSync(p)) {
  console.error('FAIL missing postman/Asset-Request-Portal.postman_collection.json');
  process.exit(1);
}
const col = JSON.parse(fs.readFileSync(p, 'utf8'));

if (!/v2\.1/.test(col.info && col.info.schema || '')) fail('collection schema is not v2.1');
const vars = col.variable || [];
if (!vars.some((v) => v.key === 'baseUrl')) fail('missing baseUrl variable');

const folders = ['00 Auth', '01 Requests (happy path)', '02 Validation & errors', '03 Assets & audit'];
for (const name of folders) {
  if (!(col.item || []).some((i) => i.name === name && Array.isArray(i.item))) fail(`missing folder: ${name}`);
}
const items = (col.item || []).flatMap((i) => i.item || []);
if (items.length !== 14) fail(`expected 14 requests, found ${items.length}`);

for (const item of items) {
  const url = (item.request && item.request.url && item.request.url.raw) || '';
  if (!url.includes('{{baseUrl}}')) fail(`${item.name}: URL does not use baseUrl`);
  if (!Array.isArray(item.response) || item.response.length < 1) fail(`${item.name}: no saved examples`);
  for (const r of item.response || []) {
    if (typeof r.code !== 'number') fail(`${item.name}: example without numeric code`);
  }
  const ev = (item.event || []).find((e) => e.listen === 'test');
  const exec = ev && ev.script && ev.script.exec ? ev.script.exec.join('\n') : '';
  if (!exec.includes('pm.test')) fail(`${item.name}: no pm.test script`);
}

const hasExample = (itemName, code) => {
  const item = items.find((i) => i.name === itemName);
  return item && (item.response || []).some((r) => r.code === code);
};
for (const [name, code] of [
  ['Get request by id', 404], ['Submit request', 422],
  ['Approve request', 403], ['Reserve asset', 409],
]) {
  if (!hasExample(name, code)) fail(`${name}: missing ${code} example`);
}

if (process.exitCode) { console.error('collection check FAILED'); process.exit(1); }
console.log('collection check PASS');
