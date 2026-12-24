// 테스트와 README 캡처가 함께 쓰는 것: 경로, Edge 찾기, 장면 만들기, 테스트 페이지 만들기, 헤드리스 Edge 실행.
const fs = require('fs'), os = require('os'), path = require('path');
const { spawn, execFileSync } = require('child_process');

const ROOT = path.join(__dirname, '..');
const ROOM = 'TestRoomAbcdefghijkLmnop'; // 가짜 방 코드
// 장면 안의 '지금'. 시스템 시계와 상관없이 같은 결과가 나오게 고정한다. STAMP_NOW=2027-02-10T12:00 처럼 바꿀 수 있다 (로컬 시각).
const NOW = process.env.STAMP_NOW || '2026-12-23T12:00';
if (isNaN(new Date(NOW).getTime())) throw new Error('STAMP_NOW 를 읽지 못했어요: ' + NOW);
// 모든 장면 맨 앞에 넣는 스크립트: new Date() 와 Date.now() 만 NOW 에서 시작해 실제 흐른 만큼 가고, 인자가 있는 new Date(...)·Date.UTC·Date.parse 는 그대로다.
const CLOCK = `<script>(()=>{const D=Date,t0=D.now(),base=new D(${JSON.stringify(NOW)}).getTime(),now=()=>base+(D.now()-t0);window.Date=class extends D{constructor(...a){a.length?super(...a):super(now())}static now(){return now()}}})()</script>`;
const APP = ['index.html', 'style.css', 'icon.png', 'img', 'js', 'strings']; // 앱이 실제로 읽는 것만 장면 폴더로 복사

// Edge 실행 파일: EDGE 환경변수가 먼저, 없으면 Windows 기본 위치
const edge = () => {
  const c = [process.env.EDGE, ...['ProgramFiles(x86)', 'ProgramFiles', 'LOCALAPPDATA'].map(k => process.env[k] && path.join(process.env[k], 'Microsoft', 'Edge', 'Application', 'msedge.exe'))];
  const p = c.find(x => x && fs.existsSync(x));
  if (!p) throw new Error('Edge 를 찾지 못했어요. EDGE 환경변수에 msedge.exe 경로를 넣어 주세요.');
  return p;
};
const tmp = name => fs.mkdtempSync(path.join(os.tmpdir(), 'stamp-' + name + '-'));
const fileUrl = (dir, page) => 'file:///' + path.resolve(dir, page).split(path.sep).join('/') + '?r=' + ROOM;
const copyApp = out => { fs.mkdirSync(out, { recursive: true }); for (const f of APP) fs.cpSync(path.join(ROOT, f), path.join(out, f), { recursive: true }); };

// 앱을 out 으로 복사하고 장면마다 <이름>.html 을 만든다. Firebase 를 빼서 이 기기 저장(localStorage)으로 열린다.
// scenes: {이름: [head 맨 앞에 넣을 HTML(시드), 페이지가 뜬 뒤 실행할 JS]}
const buildScenes = (out, scenes) => {
  copyApp(out);
  const base = fs.readFileSync(path.join(out, 'index.html'), 'utf8').split('\r\n').join('\n');
  for (const [name, [head, js]] of Object.entries(scenes)) {
    let s = base.replace('<html lang="ko">', `<html lang="ko" data-theme="${name.startsWith('dark') ? 'dark' : 'light'}">`)
      .replace('<head>', '<head>' + CLOCK + head)
      .replace('</head>', '<style>*,*::before,*::after{transition:none!important;animation-duration:0s!important}.banner{display:none!important}</style></head>')
      .replace(/<script src="https:\/\/www\.gstatic[^\n]*\n<script src="https:\/\/www\.gstatic[^\n]*\n<script src="firebase-config\.js"><\/script>/, '');
    if (s.includes('firebasejs')) throw new Error('firebase still in page');
    s = s.replace('</body>', `<script>window.onerror=(m,u,l)=>{document.title='ERR '+m+' @'+l};${js}</script></body>`);
    fs.writeFileSync(path.join(out, name + '.html'), s);
  }
};
// 장면 스크립트를 짧게 쓰는 도우미
const at = (ms, js) => `setTimeout(()=>{${js}},${ms});`;
const c = id => `document.getElementById('${id}').click();`;
const q = s => `document.querySelector('${s}').click();`;

// 장면 src 를 바탕으로 테스트 페이지 dst 를 만든다. test 는 페이지 안에서 도는 JS 이고 ok(이름, 값) 으로 결과를 남긴다.
// 끝나면 <title> 이 "ALL n OK" 또는 실패한 항목 목록이 된다. fix: [[찾을 글, 바꿀 글], ...]
const wrap = (dir, src, dst, fix, test) => {
  let s = fs.readFileSync(path.join(dir, src), 'utf8');
  for (const [a, b] of fix) { if (!s.includes(a)) throw new Error('fix ' + dst); s = s.replace(a, b); }
  s = s.replace(/<script>window\.onerror[\s\S]*?<\/script><\/body>/, `<script>window.onerror=(m,u,l)=>{document.title='ERR '+m+' @'+l};
setTimeout(async()=>{const out=[],w=ms=>new Promise(r=>setTimeout(r,ms)),$$=id=>document.getElementById(id),Q=s=>document.querySelector(s),QA=s=>document.querySelectorAll(s),ok=(n,v)=>{out.push((v?'ok ':'FAIL ')+n);document.body.setAttribute('data-out',out.join(' / '))};
const V=()=>JSON.parse(localStorage.getItem('stamp-visits')||'[]'),F=()=>JSON.parse(localStorage.getItem('stamp-fans')||'null'),N=()=>JSON.parse(localStorage.getItem('stamp-names'));
const chg=(sel,v)=>{const e=Q(sel);e.value=v;e.dispatchEvent(new Event('change',{bubbles:true}))};
const msg=()=>$$('tmsg').textContent;
try{${test}}catch(e){out.push('ERROR '+e.message+' '+(e.stack||'').split('\\n')[1])}
document.title=out.filter(x=>!x.startsWith('ok')).join(' | ')||'ALL '+out.length+' OK';document.body.setAttribute('data-out',out.join(' / '))},500)</script></body>`);
  fs.writeFileSync(path.join(dir, dst), s);
  return dst;
};

// 헤드리스 Edge 를 실제 시간으로 띄워 <title> 이 ALL / FAIL / ERR 가 될 때까지 기다린다. [title, data-out] 을 돌려준다.
const run = async (url, sec = 90) => {
  const port = 9300 + Math.floor(Math.random() * 500), ud = tmp('cdp');
  const proc = spawn(edge(), ['--headless=new', '--disable-gpu', '--remote-debugging-port=' + port, '--user-data-dir=' + ud, 'about:blank'], { stdio: 'ignore' });
  const sleep = ms => new Promise(r => setTimeout(r, ms));
  try {
    let ws;
    for (let i = 0; i < 50 && !ws; i++) { await sleep(200); try { const l = await (await fetch(`http://127.0.0.1:${port}/json`)).json(); const p = l.find(x => x.type === 'page'); if (p) ws = p.webSocketDebuggerUrl; } catch {} }
    if (!ws) throw new Error('Edge 에 연결하지 못했어요');
    const so = new WebSocket(ws); await new Promise(r => so.onopen = r);
    let id = 0; const pend = {};
    so.onmessage = e => { const m = JSON.parse(e.data); if (m.id && pend[m.id]) { pend[m.id](m.result); delete pend[m.id]; } };
    const send = (method, params = {}) => new Promise(r => { pend[++id] = r; so.send(JSON.stringify({ id, method, params })); });
    await send('Page.navigate', { url });
    const t0 = Date.now(); let last = '';
    while (Date.now() - t0 < sec * 1000) {
      await sleep(1000);
      const r = await send('Runtime.evaluate', { expression: "document.title+'\\n'+(document.body&&document.body.getAttribute('data-out')||'')", returnByValue: true });
      last = r && r.result && r.result.value || '';
      const t = last.split('\n')[0];
      if (t.startsWith('ALL') || t.includes('FAIL') || t.includes('ERR')) break;
    }
    so.close();
    return last.split('\n');
  } finally { proc.kill(); await sleep(300); try { fs.rmSync(ud, { recursive: true, force: true }); } catch {} }
};

// 페이지를 폭 500, 높이 1000 으로 찍어 png 로 저장한다.
const shot = (url, png) => {
  const ud = tmp('shot');
  try { execFileSync(edge(), ['--headless=new', '--disable-gpu', '--hide-scrollbars', '--user-data-dir=' + ud, '--window-size=500,1000', '--force-device-scale-factor=1', '--virtual-time-budget=4000', '--screenshot=' + png, url], { stdio: 'ignore' }); }
  finally { try { fs.rmSync(ud, { recursive: true, force: true }); } catch {} }
};

module.exports = { ROOT, ROOM, tmp, fileUrl, copyApp, buildScenes, at, c, q, wrap, run, shot };
