// @ts-check
// 화면 문구 채우기, 버튼 연결, 두 번 탭 확대 막기, 자동 업데이트, 시작

// index.html의 data-s(글자), data-s-aria(읽어 주는 이름), data-s-ph(입력 안내)를 문구 파일로 채운다
document.documentElement.lang=S.lang;
{
  const str=/** @type {Record<string,string>} */(/** @type {unknown} */(S));
  /** @type {NodeListOf<HTMLInputElement>} */(document.querySelectorAll('[data-s],[data-s-aria],[data-s-ph]')).forEach(e=>{const d=e.dataset;if(d.s)e.textContent=str[d.s];if(d.sAria)e.setAttribute('aria-label',str[d.sAria]);if(d.sPh)e.placeholder=str[d.sPh]});
}
$('wk').innerHTML=WD.map(w=>`<span>${w}</span>`).join('');
$('yr').onclick=openYear;$('yclose').onclick=closeYear;
$('yprev').onclick=()=>{yv--;renderYear()};$('ynext').onclick=()=>{yv++;renderYear()};
$('months').onclick=e=>{const b=hit(e,'[data-m]');if(!b)return;view={y:yv,m:Number(b.dataset.m)};closeYear();render();scrollTo(0,0)};
{
  // 두 번 빨리 누르면 확대되는 대신 한 번 누른 것으로
  let lastTap=0;
  document.addEventListener('touchend',e=>{
    if(e.touches.length||e.changedTouches.length!==1)return;
    const t=Date.now(),quick=t-lastTap<350;lastTap=t;
    if(!quick||hit(e,'input,textarea,select'))return;
    e.preventDefault();
    const b=hit(e,'button,a,[data-d],[data-k],[data-m]');
    if(b&&!(/** @type {HTMLButtonElement} */(b).disabled))b.click();
  },{passive:false});
}
// 새 버전이 올라오면 다시 불러온다 (홈 화면 앱 포함)
const VER=APP_VER;
async function checkUpdate(){
  if(openD||hold||yearOpen||qOpen||cOpen||bOpen)return;
  try{
    const t=await (await fetch(location.pathname+'?ver-check='+Date.now(),{cache:'no-store'})).text();
    const m=t.match(/<meta name="app-ver" content="([^"]+)"/);
    if(!m||m[1]===VER)return;
    let tried=null;try{tried=sessionStorage.getItem('upd')}catch(e){}
    if(tried===m[1])return;
    try{sessionStorage.setItem('upd',m[1])}catch(e){}
    location.replace(location.pathname+'?'+(room?'r='+room+'&':'')+'v='+m[1]);
  }catch(e){}
}
setTimeout(checkUpdate,1500);
document.addEventListener('visibilitychange',()=>{if(document.hidden)return;checkUpdate();const n=new Date(),t=ymd(n.getFullYear(),n.getMonth(),n.getDate());if(t!==TODAY){now=n;TODAY=t;render()}});
$('prev').onclick=()=>shift(-1);$('next').onclick=()=>shift(1);
$('tdy').onclick=()=>{view={y:now.getFullYear(),m:now.getMonth()};render();const c=document.querySelector('.day.tdy');if(c){c.classList.add('ping');c.scrollIntoView({block:'center',behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'auto':'smooth'})}};
/** data-k(또는 data-<attr>) 값을 도장 종류로. 모르는 값이면 null @param {HTMLElement|null} b @param {string} [attr] */
const kindAt=(b,attr='k')=>{const k=b?.dataset[attr]||'';return isKind(k)?k:null};
$('chips').onclick=e=>{const k=kindAt(hit(e,'[data-k]'));if(k&&ready)pick(k)};
$('tools').onclick=e=>{const k=kindAt(hit(e,'[data-k]'));if(k)pick(k)};
$('hint').onclick=e=>{if(/** @type {Element} */(e.target).id==='drop'){hold=null;renderTray()}};
$('grid').onclick=e=>{const c=hit(e,'[data-d]');if(!c?.dataset.d)return;hold&&ready?stamp(c.dataset.d,c):openDay(c.dataset.d)};
$('log').onclick=e=>{const b=hit(e,'[data-d]');if(b?.dataset.d)openDay(b.dataset.d,b.dataset.id)};
$('dday').onclick=openQuit;$('qclose').onclick=closeQuit;$('giveup').onclick=()=>quit.p?restart():openCf();
$('chok').onclick=()=>$('cheer').classList.remove('on');
$('cheer').onclick=e=>{if(/** @type {Element} */(e.target).id==='cheer')$('cheer').classList.remove('on')};
$('cfno').onclick=closeCf;$('cfok').onclick=giveUp;
$('cf').onclick=e=>{if(/** @type {Element} */(e.target).id==='cf')closeCf()};
$('veil').onclick=()=>{if(qOpen)closeQuit();else closeSheet()};$('done').onclick=closeSheet;
document.addEventListener('keydown',e=>{if(e.key==='Escape'){if(escCoupons()||escBallpark())return;if($('cheer').classList.contains('on'))$('cheer').classList.remove('on');else if($('cf').classList.contains('on'))closeCf();else if(qOpen)closeQuit();else if(yearOpen)closeYear();else if(openD)closeSheet();else if(hold){hold=null;renderTray()}}});
$('sheet').onclick=e=>{
  const del=hit(e,'[data-del]'),add=kindAt(hit(e,'[data-add]'),'add');
  if(del){
    saveMemos();
    const it=items.find(i=>i.id===del.dataset.del);if(!it)return;
    items=items.filter(i=>i!==it);render();
    store.remove(it.id).catch(()=>toast(S.delFail));
    toast(S.deleted(TM[it.t].n),S.undo,()=>{items.push(it);render();store.add(it).catch(()=>{})});
  }
  if(add&&ready&&openD){
    if(full(add,openD.d.slice(0,7))){toast(fullMsg(add,openD.d.slice(0,7)));return}
    saveMemos();
    /** @type {Item} */
    const it={id:rid(),d:openD.d,t:add,m:'',r:Math.round(Math.random()*24-12),at:Date.now()};
    items.push(it);openD.focusId=it.id;freshId=it.id;render();
    store.add(it).catch(()=>toast(S.saveFail));
    setTimeout(()=>$('m-'+it.id)?.focus(),50);
  }
};
let sx=0,sy=0;
$('cal').addEventListener('touchstart',e=>{sx=e.touches[0].clientX;sy=e.touches[0].clientY},{passive:true});
$('cal').addEventListener('touchend',e=>{const dx=e.changedTouches[0].clientX-sx,dy=e.changedTouches[0].clientY-sy;if(Math.abs(dx)>60&&Math.abs(dy)<45)shift(dx<0?1:-1)},{passive:true});

$('share').onclick=share;
wireCoupons();
wireBallpark();
render();
{
  const saved=lsGet(RK);
  room=findRoom(location.search)||findRoom(location.hash)||(saved&&ROOM_RE.test(saved)?saved:'');
  if(room)boot();
  else{
    $('setup').hidden=false;
    $('join').onsubmit=e=>{e.preventDefault();const r=findRoom(/** @type {HTMLInputElement} */($('code')).value);if(!r){$('cerr').textContent=S.badCode;return}room=r;boot();toast(S.joined)};
    $('mk').onclick=()=>{room=newRoom();boot();setTimeout(()=>toast(S.made,S.sendAddr,share),400)};
  }
}
window.addEventListener('hashchange',()=>{const h=findRoom(location.hash);if(h&&h!==room){lsSet(RK,h);location.replace(location.pathname+'?r='+h)}});
