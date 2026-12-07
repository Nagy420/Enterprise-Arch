// Verifies the repository scaffold exists before any content is written.
const fs = require('fs');
const path = require('path');

const root = path.resolve(__dirname, '..');
const dirs = [
  'workflow', 'diagrams', path.join('diagrams', 'png'), 'postman',
  path.join('evidence', 'postman'), 'server',
  path.join('docs', 'superpowers', 'specs'),
];
const files = [
  'README.md', '.gitignore',
  path.join('docs', 'superpowers', 'specs', '2026-12-07-asset-request-portal-design.md'),
];

let failed = 0;
for (const d of dirs) {
  if (!fs.existsSync(path.join(root, d)) || !fs.statSync(path.join(root, d)).isDirectory()) {
    console.error(`FAIL missing directory: ${d}`);
    failed++;
  }
}
for (const f of files) {
  if (!fs.existsSync(path.join(root, f))) {
    console.error(`FAIL missing file: ${f}`);
    failed++;
  }
}

if (failed) {
  console.error(`structure check FAILED (${failed} missing)`);
  process.exit(1);
}
console.log('structure check PASS');
