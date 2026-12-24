// @ts-check
// 저장: 도장 기록(Firestore 또는 이 기기), 달력 방 코드, 주소 보내기, 시작

/** 저장된 값을 믿지 않고 모양을 맞춘다. 이상하면 null @param {any} o @returns {Item|null} */
const clean=o=>{
  if(!o||typeof o!=='object')return null;
  const d=String(o.d||''),t=String(o.t||'');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(d)||!isKind(t))return null;
  const r=Math.max(-20,Math.min(20,Number(o.r)||0));
  return {id:String(o.id||''),d,t,m:String(o.m||'').slice(0,300),r,at:Number(o.at)||0};
};
const LS='stamp-cal-v1';
/** Firebase 설정이 없을 때: 이 기기에만 저장 @returns {Store} */
function localStore(){
  try{items=(JSON.parse(localStorage.getItem(LS)||'null')||[]).map(clean).filter(/** @param {Item|null} i */i=>i!==null)}catch(e){items=[]}
  const save=()=>{try{localStorage.setItem(LS,JSON.stringify(items))}catch(e){}return Promise.resolve()};
  return {add:save,update:save,remove:save};
}
/** Firestore 컬렉션 rooms/{방}/stamps @param {any} col @returns {Store} */
function dbStore(col){
  const slow=setTimeout(()=>{if(!ready)banner(S.slow)},10000);
  col.onSnapshot(/** @param {any} s */s=>{
    clearTimeout(slow);
    items=s.docs.map(/** @param {any} x */x=>clean({...x.data(),id:x.id})).filter(/** @param {Item|null} i */i=>i!==null);
    if(!ready){ready=true;banner(partFailed?S.loadFailPart:'')}
    render();
  },()=>{clearTimeout(slow);banner(S.loadFail)});
  /** @param {Item} i */
  const data=i=>({d:i.d,t:i.t,m:i.m,r:i.r,at:i.at});
  return {
    add:i=>Promise.resolve(col.doc(i.id).set(data(i))),
    update:(id,p)=>Promise.resolve(col.doc(id).update(p)),
    remove:id=>Promise.resolve(col.doc(id).delete())
  };
}
const RK='stamp-room',ROOM_RE=/^[A-Za-z0-9]{20,40}$/;
const shareUrl=()=>location.origin+location.pathname+'?r='+room;
/** 붙여 넣은 주소나 코드에서 방 코드를 찾는다. 없으면 '' @param {unknown} t */
const findRoom=t=>{const s=String(t||'').trim();const m=s.match(/[?&#]r=([A-Za-z0-9]{20,40})/)||s.match(/#([A-Za-z0-9]{20,40})(?![A-Za-z0-9])/)||s.match(/^([A-Za-z0-9]{20,40})$/);return m?m[1]:''};
let room='';
function newRoom(){const a='ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789',b=new Uint32Array(24);crypto.getRandomValues(b);return Array.from(b,x=>a[x%a.length]).join('')}
async function share(){
  const url=shareUrl();
  try{if(navigator.share){await navigator.share({title:S.appName,text:S.shareText,url});return}}catch(e){if(/** @type {Error} */(e)?.name==='AbortError')return}
  try{await navigator.clipboard.writeText(url);toast(S.copied)}
  catch(e){toast(S.copyFail)}
}
/** room이 정해진 뒤 달력을 연다 */
function boot(){
  $('setup').hidden=true;
  if(location.search!=='?r='+room||location.hash)history.replaceState(null,'',location.pathname+'?r='+room);
  lsSet(RK,room);
  if(!window.FB_CONFIG||!window.firebase){try{quit=cleanQuit(JSON.parse(lsGet(QK)||'null'))||quit}catch(e){}store=localStore();couponBoot(null);ballBoot(null);ready=true;banner(S.offline);render();return}
  const app=firebase.apps.length?firebase.app():firebase.initializeApp(window.FB_CONFIG);
  const fs=firebase.firestore(app);
  fs.enablePersistence({synchronizeTabs:true}).catch(()=>{});
  const rd=fs.collection('rooms').doc(room);
  store=dbStore(rd.collection('stamps'));
  quitRef=rd.collection('meta').doc('quit');
  couponBoot(rd);
  ballBoot(rd);
  quitRef.onSnapshot(/** @param {any} s */s=>{const q=s.exists?cleanQuit(s.data()):null;if(q){quit=q;render()}},loadPartFail);
}
