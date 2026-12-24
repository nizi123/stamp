// 앱(js/, index.html)과 서버 규칙(firestore.rules)에 따로 적힌 허용 값이 같은지 본다.
// 다르면 무엇이 어디서 다른지 적고 exit 1. `npm run check` 가 부른다.
//
// 앱 쪽 값은 글자를 찾아 읽지 않고, 앱 파일을 가짜 화면·가짜 Firestore 위에서 실제로 돌려서 얻는다:
//   1) 목록과 한도 (LIMITS, PARKS, TEAMS, clean 함수가 자르는 길이 …)를 규칙과 하나씩 비교
//   2) 앱이 저장하려는 문서를 붙잡아, 규칙이 받아 주는 모양인지 검사 (항목 이름, 종류, 길이, 범위)
// 사용: node scripts/check-rules.js [rules 파일 경로]
const fs = require("fs");
const path = require("path");
const vm = require("vm");

const root = path.join(__dirname, "..");
const read = f => fs.readFileSync(path.join(root, f), "utf8");
const rulesFile = process.argv[2] || path.join(root, "firestore.rules");
const rules = fs.readFileSync(rulesFile, "utf8");
/** 검사 자체를 못 할 때 (파일 모양이 바뀌어 읽지 못함) */
const stop = msg => { console.error("규칙 검사를 하지 못했어요: " + msg); process.exit(1); };

// ── 규칙 읽기 ──────────────────────────────────────────────
const quoted = s => [...s.matchAll(/'([^']*)'/g)].map(m => m[1]);
/** 문서 한 종류의 규칙 글에서 항목별 조건을 뽑는다 */
function spec(body, name) {
  const keys = body.match(/keys\(\)\.hasOnly\(\[([^\]]*)\]\)/);
  if (!keys) stop(`${name} 규칙에서 hasOnly([...]) 를 찾지 못했어요`);
  /** @type {Record<string,{opt:boolean,type?:string,en:string[]|null,size:[string,number][],num:[string,number][]}>} */
  const out = {};
  for (const k of quoted(keys[1])) {
    const all = re => [...body.matchAll(new RegExp("request\\.resource\\.data\\." + k + re, "g"))];
    const en = [...all(" in \\[([^\\]]*)\\]").flatMap(m => quoted(m[1])), ...all(" == '([^']*)'").map(m => m[1])];
    const c = out[k] = {
      opt: body.includes(`!('${k}' in request.resource.data)`),
      type: all(" is (\\w+)")[0]?.[1],
      en: en.length ? [...new Set(en)] : null,
      size: all("\\.size\\(\\) (<=|>=|==) (\\d+)").map(m => [m[1], +m[2]]),
      num: all(" (<=|>=|<) (\\d+)").map(m => [m[1], +m[2]])
    };
    if (!c.type && !c.en) stop(`${name} 규칙에서 '${k}' 의 조건을 읽지 못했어요`);
  }
  return out;
}
/** @type {Record<string,ReturnType<typeof spec>>} */
const R = {};
{
  const parts = rules.split(/match \/rooms\/\{room\}\/(\w+)\/\{id\}/);
  for (let i = 1; i < parts.length; i += 2) {
    if (parts[i] !== "meta") { R[parts[i]] = spec(parts[i + 1], parts[i]); continue; }
    const m = parts[i + 1].split(/id == '(\w+)'/);
    for (let j = 1; j < m.length; j += 2) R["meta/" + m[j]] = spec(m[j + 1], "meta/" + m[j]);
  }
  for (const n of ["stamps", "coupons", "visits", "photos", "meta/quit", "meta/names", "meta/fans"]) if (!R[n]) stop(`규칙에서 ${n} 을 찾지 못했어요`);
}
const roomMins = [...rules.matchAll(/room\.size\(\) >= (\d+)/g)].map(m => +m[1]);
const fld = (doc, k) => R[doc][k] || stop(`${doc} 규칙에 '${k}' 항목이 없어요`);
const en = (doc, k) => fld(doc, k).en || stop(`${doc} 규칙의 '${k}' 에 허용 목록이 없어요`);
const cap = (list, what) => { const c = list.find(x => x[0] === "<=") || list.find(x => x[0] === "<"); if (!c) stop(what + " 의 한도를 규칙에서 찾지 못했어요"); return c[0] === "<" ? c[1] - 1 : c[1]; };
const maxSize = (doc, k) => cap(fld(doc, k).size, `${doc}.${k} 글자 수`);
const maxNum = (doc, k) => cap(fld(doc, k).num, `${doc}.${k}`);

// ── 앱 돌리기 ──────────────────────────────────────────────
/** 무엇을 시켜도 받아 주는 가짜 화면 요소 */
const el = () => new Proxy(function () {}, {
  get: (t, k) => k in t ? t[k] : k === Symbol.toPrimitive ? () => "" : (t[k] = el()),
  set: (t, k, v) => (t[k] = v, true),
  apply: () => el()
});
const els = {};
/** 앱이 저장하려 한 문서들: [경로, 내용] */
const writes = [];
const docs = {};
const put = (p, d) => { docs[p] = JSON.parse(JSON.stringify(d)); writes.push([p, docs[p]]); return Promise.resolve(); };
const docRef = p => ({ set: d => put(p, d), update: d => put(p, { ...docs[p], ...d }), delete: () => Promise.resolve(), get: () => Promise.resolve({ exists: false }), onSnapshot() {}, collection: n => colRef(p + "/" + n) });
const colRef = p => ({ doc: id => docRef(p + "/" + id), onSnapshot() {} });
const ctx = vm.createContext({
  document: { getElementById: id => els[id] ??= el(), querySelectorAll: () => [], documentElement: el(), body: el() },
  navigator: {}, setTimeout: () => 0, clearTimeout() {}, console,
  __rd: docRef("rooms/room")
});
const run = (code, name) => vm.runInContext(code, ctx, { filename: name });
let JS;
/** 저장 함수를 돌리다 멈췄으면 그 까닭 */
let driveErr = "";
try {
  run("function render(){}", "render");
  for (const f of ["strings/ko.js", "js/util.js", "js/store.js", "js/quit.js", "js/coupon.js", "js/ballpark.js"]) run(read(f), f);
  // 목록과 한도: clean 함수에 가장 긴 글, 가장 큰 숫자를 넣어 본다
  JS = run(`{
    const L='가'.repeat(2000),D='2026-01-01';
    const it=clean({id:'s1',d:D,t:LIMITS[0].k,m:L,r:99,at:1}),cc=cleanCoupon({id:'c9',n:L,b:L,w:L,u:D,c:999,f:'b',at:1,used:D});
    const cv=cleanVisit({id:'v9',p:PARKS[PARKS.length-1].k,d:D,h:'?',v:'?',hs:1e9,vs:1e9,m:L,n:1e9,at:1}),nm=cleanNames({a:L,b:L});
    let roomMin=1;while(roomMin<99&&!ROOM_RE.test('A'.repeat(roomMin)))roomMin++;
    ({kinds:LIMITS.map(t=>t.k),parks:PARKS.map(p=>p.k),teams:TEAMS.slice(),who:['a','b','ab','c',''].filter(isWho),
      taken:[...new Set(['','a','b','ab','ba'].map(cleanTaken))],colors:CC.length,pnum:PNUM,pmax:PMAX,roomMin,
      memo:it.m.length,cn:cc.n.length,cb:cc.b.length,cw:cc.w.length,na:nm.a.length,nb:nm.b.length,
      vm:cv.m.length,vn:cv.n,hs:cv.hs,vs:cv.vs,idLen:rid().length+2})
  }`, "check-rules");
} catch (e) {
  stop("앱 코드를 돌리다가 멈췄어요. " + (e && e.stack || e));
}
try {
  // 저장: 가장 긴 글, 가장 큰 숫자를 넣고 앱의 저장 함수를 그대로 부른다
  run(`{
    const L='가'.repeat(2000),L2='나'.repeat(2000),D='2026-01-01';
    room='R'.repeat(24);couponBoot(__rd);ballBoot(__rd);quitRef=__rd.collection('meta').doc('quit');
    // 도장
    const st=dbStore(__rd.collection('stamps')),it=clean({id:'s1',d:D,t:LIMITS[0].k,m:L,r:99,at:1});
    LIMITS.forEach((t,i)=>st.add({...it,id:'s'+i,t:t.k}));st.update('s0',{m:it.m});
    // 이름과 휴대폰 주인
    field('wna').value=L;field('wnb').value=L2;wSel='a';saveWho();
    saveNames(cleanNames({a:L,b:L2,t:'ba'}));
    // 쿠폰: 주기, 쓰기, 그리고 clean 을 거친 값
    field('in').value=L;field('ib').value=L;field('iw').value=L;iPer='m1';iCol=CC.length-1;issueOpen=true;sendCoupon();
    const used=coupons[coupons.length-1];used.used=TODAY;putCoupon(used);
    const cc=cleanCoupon({id:'c9',n:L,b:L,w:L,u:D,c:999,f:'b',at:1,used:D});putCoupon(cc);
    // 직관: 사진을 가득 채운 경기 기록, 경기 기록 없는 방문, clean 을 거친 값
    const P='data:image/jpeg;base64,',rec=(v,ph)=>{rEdit=null;rPark=PARKS[0].k;rH=parkOf(rPark).t[0];rV=v;rHs=99;rVs=99;rPh=ph;rBusy=0;field('rdate').value=D;field('rmemo').value=L;recOpen=true;saveRec()};
    rec(TEAMS.filter(t=>t!==parkOf(PARKS[0].k).t[0]).pop(),Array.from({length:PNUM},()=>P+'A'.repeat(PMAX-P.length)));
    rec('',[]);
    const cv=cleanVisit({id:'v9',p:PARKS[PARKS.length-1].k,d:D,h:'?',v:'?',hs:1e9,vs:1e9,m:L,n:1e9,at:1});putVisit(cv,null);
    // 응원팀, 금연
    fSel={a:TEAMS[0],b:''};saveFans();
    saveQuit({...quit,p:true,ps:TODAY},quit);saveQuit({from:TODAY,n:quit.n+1,p:false,ps:''},quit);
  }`, "check-rules-save");
} catch (e) {
  driveErr = String(e && e.stack || e).split("\n").filter(l => /Error|^\s+at /.test(l)).slice(0, 3).join("\n    ");
}

// ── 비교 ──────────────────────────────────────────────────
const maxlen = (file, id) => {
  const tag = read(file).match(new RegExp(`<[^>]*\\bid="${id}"[^>]*>`));
  const m = tag && tag[0].match(/maxlength="(\d+)"/);
  return m ? +m[1] : stop(`${file} 에서 #${id} 의 maxlength 를 찾지 못했어요`);
};
const one = (file, re, what) => { const m = read(file).match(re); return m ? +m[1] : stop(`${file} 에서 ${what} 을 찾지 못했어요`); };

const bad = [];
let n = 0;
const show = v => Array.isArray(v) ? v.map(x => x === "" ? "''" : x).join(", ") : String(v);
/** 두 값이 같아야 한다. mode '<=' 이면 앱 값이 규칙 값보다 크지만 않으면 된다 */
function same(what, jsWhere, js, rulesWhere, ru, mode = "=") {
  n++;
  const arr = Array.isArray(js), a = arr ? [...js].sort() : js, b = arr ? [...ru].sort() : ru;
  const ok = mode === "<=" ? a <= b : JSON.stringify(a) === JSON.stringify(b);
  if (ok) { console.log(`  ✓ ${what}: ${show(js)}${mode === "<=" ? ` (규칙 한도 ${ru})` : ""}`); return; }
  const lines = [`✗ ${what}${mode === "<=" ? ": 앱 값이 규칙 한도보다 커요" : " 값이 서로 달라요"}`, `    앱   (${jsWhere}): ${show(js)}`, `    규칙 (${rulesWhere}): ${show(ru)}`];
  if (arr) {
    const onlyJs = js.filter(x => !ru.includes(x)), onlyRu = ru.filter(x => !js.includes(x));
    if (onlyJs.length) lines.push(`    앱에만 있음: ${show(onlyJs)}`);
    if (onlyRu.length) lines.push(`    규칙에만 있음: ${show(onlyRu)}`);
  }
  bad.push(lines.join("\n"));
}

console.log("앱과 firestore.rules 의 허용 값 비교");
same("도장 종류", "js/util.js LIMITS", JS.kinds, "stamps 의 t", en("stamps", "t"));
same("구장", "js/ballpark.js PARKS", JS.parks, "visits 의 p", en("visits", "p"));
same("구단 (홈팀)", "js/ballpark.js TEAMS", JS.teams, "visits 의 h", en("visits", "h"));
for (const [doc, k, what] of [["visits", "v", "원정팀"], ["meta/fans", "a", "응원팀 a"], ["meta/fans", "b", "응원팀 b"]])
  same(`구단 (${what}, 없음 '' 포함)`, "js/ballpark.js TEAMS 와 ''", ["", ...JS.teams], `${doc} 의 ${k}`, en(doc, k));
same("쿠폰을 준 사람", "js/coupon.js isWho", JS.who, "coupons 의 f", en("coupons", "f"));
same("휴대폰 주인이 정해진 사람", "js/coupon.js cleanTaken", JS.taken, "meta/names 의 t", en("meta/names", "t"));
same("쿠폰 색 번호의 최댓값", "js/coupon.js CC 개수 - 1", JS.colors - 1, "coupons 의 c", maxNum("coupons", "c"));
same("직관 사진 수", "js/ballpark.js PNUM", JS.pnum, "visits 의 n", maxNum("visits", "n"));
same("직관 사진 수 (clean)", "js/ballpark.js cleanVisit", JS.vn, "visits 의 n", maxNum("visits", "n"));
same("사진 번호의 최댓값", "js/ballpark.js PNUM - 1", JS.pnum - 1, "photos 의 i", maxNum("photos", "i"));
same("사진 한 장 크기", "js/ballpark.js PMAX", JS.pmax, "photos 의 s", maxSize("photos", "s"), "<=");
same("사진이 가리키는 방문 id 길이", "js/util.js rid", JS.idLen, "photos 의 v", maxSize("photos", "v"), "<=");
same("홈팀 점수 최댓값", "js/ballpark.js cleanVisit", JS.hs, "visits 의 hs", maxNum("visits", "hs"));
same("원정팀 점수 최댓값", "js/ballpark.js cleanVisit", JS.vs, "visits 의 vs", maxNum("visits", "vs"));
for (const [what, val, where] of [["도장 메모 글자 수", JS.memo, "js/store.js clean"], ["도장 메모 글자 수 (입력 칸)", one("js/calendar.js", /maxlength="(\d+)"/, "메모 칸 maxlength"), "js/calendar.js maxlength"], ["도장 메모 글자 수 (저장할 때)", one("js/calendar.js", /\.value\.trim\(\)\.slice\(0,(\d+)\)/, "saveMemos 의 slice"), "js/calendar.js saveMemos"]])
  same(what, where, val, "stamps 의 m", maxSize("stamps", "m"));
for (const [k, what, val, id] of [["n", "쿠폰 이름", JS.cn, "in"], ["b", "쿠폰 내용", JS.cb, "ib"], ["w", "쿠폰 이유", JS.cw, "iw"]]) {
  same(`${what} 글자 수`, "js/coupon.js cleanCoupon", val, `coupons 의 ${k}`, maxSize("coupons", k));
  same(`${what} 글자 수 (입력 칸)`, `index.html #${id} maxlength`, maxlen("index.html", id), `coupons 의 ${k}`, maxSize("coupons", k));
}
for (const [k, val, id] of [["a", JS.na, "wna"], ["b", JS.nb, "wnb"]]) {
  same(`이름 ${k} 글자 수`, "js/coupon.js cleanNames", val, `meta/names 의 ${k}`, maxSize("meta/names", k));
  same(`이름 ${k} 글자 수 (입력 칸)`, `index.html #${id} maxlength`, maxlen("index.html", id), `meta/names 의 ${k}`, maxSize("meta/names", k));
}
same("직관 메모 글자 수", "js/ballpark.js cleanVisit", JS.vm, "visits 의 m", maxSize("visits", "m"));
same("직관 메모 글자 수 (입력 칸)", "index.html #rmemo maxlength", maxlen("index.html", "rmemo"), "visits 의 m", maxSize("visits", "m"));
same("방 코드 최소 길이", "js/store.js ROOM_RE", Array(roomMins.length).fill(JS.roomMin), "room.size() >=", roomMins);

// 앱이 저장하려 한 문서가 규칙을 통과하는 모양인지
const typeOk = { string: v => typeof v === "string", number: v => typeof v === "number", int: v => Number.isInteger(v), bool: v => typeof v === "boolean" };
const cmp = { "<=": (a, b) => a <= b, ">=": (a, b) => a >= b, "<": (a, b) => a < b, "==": (a, b) => a === b };
function validate(doc, sp) {
  const errs = Object.keys(doc).filter(k => !sp[k]).map(k => `'${k}' 항목은 규칙의 hasOnly 목록에 없어요`);
  for (const [k, c] of Object.entries(sp)) {
    const v = doc[k], val = typeof v === "string" && v.length > 30 ? `${v.length}자` : JSON.stringify(v);
    if (v === undefined) { if (!c.opt) errs.push(`'${k}' 항목이 빠졌어요`); continue; }
    if (c.type && !(typeOk[c.type] || stop(`규칙의 종류 '${c.type}' 을 몰라요`))(v)) errs.push(`'${k}' 는 ${c.type} 이어야 하는데 ${val}`);
    if (c.en && !c.en.includes(v)) errs.push(`'${k}' 값 ${val} 은 규칙 목록(${show(c.en)})에 없어요`);
    const eq = c.size.filter(s => s[0] === "==").map(s => s[1]);
    if (eq.length && !eq.includes(v.length)) errs.push(`'${k}' 길이는 ${eq.join(" 또는 ")} 이어야 하는데 ${v.length}`);
    for (const [op, lim] of c.size) if (op !== "==" && !cmp[op](v.length, lim)) errs.push(`'${k}' 길이 ${v.length}: 규칙은 ${op} ${lim}`);
    for (const [op, lim] of c.num) if (!cmp[op](v, lim)) errs.push(`'${k}' 값 ${val}: 규칙은 ${op} ${lim}`);
  }
  return errs;
}

setImmediate(() => {   // 사진 저장처럼 한 박자 늦게 나가는 쓰기를 기다린다
  const kind = p => { const s = p.split("/"); return s[2] === "meta" ? "meta/" + s[3] : s[2]; };
  const seen = {};
  for (const [p, d] of writes) {
    const k = kind(p);
    (seen[k] ??= { n: 0, keys: new Set() }).n++;
    Object.keys(d).forEach(x => seen[k].keys.add(x));
    const errs = validate(d, R[k] || stop(`앱이 저장하는 ${p} 에 맞는 규칙이 없어요`));
    if (errs.length) bad.push(`✗ 앱이 저장하는 문서를 규칙이 거부해요: ${k} (${p})\n` + errs.map(e => "    " + e).join("\n"));
  }
  if (driveErr) bad.push("✗ 앱의 저장 함수를 끝까지 돌리지 못해서 저장 문서 검사를 다 하지 못했어요 (위의 어긋난 값 때문일 수 있어요)\n    " + driveErr);
  else for (const k of Object.keys(R)) {
    if (!seen[k]) stop(`앱이 ${k} 문서를 저장하게 만들지 못했어요 (이 스크립트를 고쳐야 해요)`);
    same(`${k} 문서의 항목 이름`, `앱이 저장한 ${k} 문서 ${seen[k].n}개`, [...seen[k].keys], `${k} 의 hasOnly`, Object.keys(R[k]));
  }
  if (bad.length) {
    console.error(`\n${bad.join("\n\n")}\n\n앱과 firestore.rules 가 ${bad.length}곳에서 어긋나요. 한쪽을 고쳐서 맞춰 주세요 (규칙을 고치면 따로 배포해야 해요).`);
    process.exit(1);
  }
  console.log(`모두 같아요: 값 ${n}가지, 저장 문서 ${writes.length}개가 규칙을 통과하는 모양이에요.`);
});
