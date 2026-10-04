import { readFileSync, writeFileSync } from 'node:fs';

const fix = process.argv.includes('--fix');
const files = process.argv.slice(2).filter((a) => a !== '--fix');

for (const f of files) {
  const s = readFileSync(f, 'utf8');
  const pairs = {};
  for (const m of s.matchAll(/\\[\s\S]/g)) pairs[m[0]] = (pairs[m[0]] || 0) + 1;
  console.log(f, JSON.stringify(pairs));
  if (fix) {
    const out = s.replace(/\\`/g, '`').replace(/\\\$\{/g, '${');
    if (out !== s) {
      writeFileSync(f, out);
      console.log('  fixed');
    }
  }
}
