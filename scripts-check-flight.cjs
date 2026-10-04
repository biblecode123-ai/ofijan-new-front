const fs = require('fs');
const html = fs.readFileSync(process.argv[2] || '/tmp/dev-login.html', 'utf8');

const re = /self\.__next_f\.push\(\[([\s\S]*?)\]\)/g;
let m;
let count = 0;
while ((m = re.exec(html)) !== null) {
  count++;
  const arg = m[1];
  if (arg.trim() === '0') {
    console.log(`push #${count}: bootstrap [0]`);
    continue;
  }
  // arg is: 1,"....string...."
  const firstComma = arg.indexOf(',');
  const tag = arg.slice(0, firstComma).trim();
  const strLiteral = arg.slice(firstComma + 1).trim();
  let data;
  try {
    data = JSON.parse(strLiteral);
  } catch (e) {
    console.log(`push #${count}: tag=${tag} STRING PARSE FAILED: ${e.message}`);
    console.log('head:', strLiteral.slice(0, 100));
    console.log('tail:', strLiteral.slice(-100));
    continue;
  }
  const rows = data.split('\n');
  console.log(`push #${count}: tag=${tag} len=${data.length} rows=${rows.length}`);
  console.log('  row ids:', rows.slice(0, 30).map((r) => r.split(':')[0]).join(','));
  console.log('  has root row 0:', rows.some((r) => r.startsWith('0:')));
  console.log('  tail:', JSON.stringify(data.slice(-100)));
}
console.log('total pushes:', count);
