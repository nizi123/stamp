// npm run shots: README 캡처 17장을 docs/screens 에 다시 만든다 (500x1000, 헤드리스 Edge).
// 찍기 전에 장면 폴더의 strings/ko.js 에서 애칭(who, pet, sig)을 비우고, 원래 값이 장면 폴더에 남아 있으면 멈춘다.
const fs = require('fs'), path = require('path');
const { ROOT, tmp, fileUrl, shot } = require('../../tests/lib');

const KEYS = ['who', 'pet', 'sig'];
const re = k => new RegExp(`const ${k}='([^']*)'`);
const anonymize = dir => {
  const f = path.join(dir, 'strings', 'ko.js');
  let s = fs.readFileSync(f, 'utf8');
  const secrets = KEYS.map(k => { const m = s.match(re(k)); if (!m) throw new Error('ko.js 에 const ' + k + '= 가 없어요'); return m[1]; }).filter(Boolean);
  for (const k of KEYS) s = s.replace(re(k), `const ${k}=''`);
  fs.writeFileSync(f, s);
  const left = [];
  const walk = d => { for (const e of fs.readdirSync(d, { withFileTypes: true })) { const p = path.join(d, e.name); if (e.isDirectory()) walk(p); else { const t = fs.readFileSync(p, 'utf8'); if (secrets.some(v => t.includes(v))) left.push(path.relative(dir, p)); } } };
  walk(dir);
  if (left.length) throw new Error('애칭이 장면 폴더에 남아 있어요: ' + left.join(', '));
};

// [장면 만드는 모듈, {장면: 캡처 이름}]
const sets = [
  ['../../tests/bpbuild', { main: 'main', map: 'ballpark', list: 'ballpark-list', visit: 'ballpark-visit', rec: 'ballpark-stamp', fans: 'ballpark-fans' }],
  ['../../tests/cpbuild', { year: 'year', box: 'coupons', detail: 'coupon', used: 'coupon-used', issue: 'coupon-give', who: 'coupon-who' }],
  ['./rqbuild', { quit: 'quit', giveup: 'giveup', cheer: 'cheer', restart: 'restart', day: 'memo' }],
];
const out = path.join(ROOT, 'docs', 'screens');
let n = 0;
for (const [mod, map] of sets) {
  const dir = tmp('shots');
  require(mod).build(dir);
  anonymize(dir);
  for (const [scene, name] of Object.entries(map)) {
    const png = path.join(out, name + '.png');
    fs.rmSync(png, { force: true });
    shot(fileUrl(dir, scene + '.html'), png);
    if (!fs.existsSync(png)) throw new Error('캡처 실패: ' + name);
    console.log(name + '.png'); n++;
  }
  fs.rmSync(dir, { recursive: true, force: true });
}
console.log(n + '장을 docs/screens 에 만들었어요');
