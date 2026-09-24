const fs = require('fs');
const dirs = [
  'src/theme',
  'src/lib',
  'src/store',
  'src/hooks',
  'src/components',
  'src/data',
  'app/(auth)',
  'app/(agent)/users',
  'app/(agent)/commissions',
  'assets'
];

dirs.forEach(d => {
  const fullPath = `c:/projects/the-pos/nillar-agent/${d}`;
  fs.mkdirSync(fullPath, { recursive: true });
  console.log(`Created: ${fullPath}`);
});

console.log('\nVerifying directories:');
dirs.forEach(d => {
  const p = `c:/projects/the-pos/nillar-agent/${d}`;
  console.log(fs.existsSync(p) ? `✓ EXISTS: ${p}` : `✗ MISSING: ${p}`);
});
