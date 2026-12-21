// @ts-check
// 야구장 도장깨기: 머리글 버튼, 지도와 목록, 도장 찍기(날짜·사진·경기 기록), 방문 기록, 우리 응원팀

/** @type {Team[]} */
const TEAMS=['lotte','hanwha','samsung','kia','nc','lg','doosan','kiwoom','ssg','kt'];
/** 도장 테두리 색 @type {Record<Team,string>} */
const TC={lotte:'#0b2a5b',hanwha:'#d9560f',samsung:'#0a57b5',kia:'#c4122f',nc:'#1f4e8c',lg:'#b5124d',doosan:'#1d2a6b',kiwoom:'#7d1a3a',ssg:'#c8102e',kt:'#2b2b2b'};
/** 두 사람 색 (이름 정하기 화면과 같다) @type {Record<Who,string>} */
const WC={a:'#d42a6a',b:'#2f6fdb'};
/** 1군 홈구장. t: 홈팀, lat/lon: 실제 위치, x/y: 지도(353×450) 위 도장 자리.
 *  수도권 네 곳은 왼쪽 확대 상자 안에, 창원·사직은 붙어 있어서 바다 쪽으로 빼서 둔다.
 *  @type {{k:Park,t:Team[],lat:number,lon:number,x:number,y:number}[]} */
const PARKS=[
  {k:'jamsil',t:['lg','doosan'],lat:37.516,lon:127.073,x:97,y:196},
  {k:'gocheok',t:['kiwoom'],lat:37.498,lon:126.867,x:37,y:196},
  {k:'incheon',t:['ssg'],lat:37.437,lon:126.693,x:37,y:266},
  {k:'suwon',t:['kt'],lat:37.3,lon:127.01,x:97,y:266},
  {k:'daejeon',t:['hanwha'],lat:36.317,lon:127.429,x:213,y:197},
  {k:'daegu',t:['samsung'],lat:35.841,lon:128.681,x:296,y:222},
  {k:'gwangju',t:['kia'],lat:35.168,lon:126.889,x:179,y:284},
  {k:'changwon',t:['nc'],lat:35.222,lon:128.582,x:258,y:334},
  {k:'sajik',t:['lotte'],lat:35.194,lon:129.061,x:318,y:334}
];
const CAPITAL=['jamsil','gocheok','incheon','suwon'];
const PROT=[-8,6,-4,9,-10,5,-6,8,-9];
/** @param {unknown} t @returns {t is Team} */
const isTeam=t=>TEAMS.includes(/** @type {Team} */(t));
/** @param {unknown} p @returns {p is Park} */
const isPark=p=>PARKS.some(x=>x.k===p);
/** @param {Park} p */
const parkOf=p=>/** @type {typeof PARKS[number]} */(PARKS.find(x=>x.k===p));

// 지도: 경도·위도를 353×450 그림 좌표로
/** @param {number} lon */
const MX=lon=>(lon-124)*62;
/** @param {number} lat */
const MY=lat=>(38.9-lat)*76.3;
const COAST=[[126.1,37.75],[126.68,37.95],[127.1,38.2],[127.6,38.3],[128.1,38.3],[128.35,38.6],[128.6,38.15],[128.9,37.75],[129.2,37.4],[129.4,36.9],[129.42,36.4],[129.57,36.05],[129.45,35.7],[129.35,35.45],[129.2,35.18],[129.0,35.05],[128.6,35.1],[128.4,34.85],[127.9,34.95],[127.6,34.75],[127.3,34.6],[126.9,34.45],[126.5,34.3],[126.3,34.6],[126.45,34.9],[126.4,35.3],[126.6,35.6],[126.7,36.0],[126.55,36.3],[126.15,36.7],[126.5,36.95],[126.8,37.1],[126.6,37.4],[126.5,37.6]];
const LAND='M'+COAST.map(([lo,la])=>MX(lo).toFixed(1)+' '+MY(la).toFixed(1)).join('L')+'Z';

/** @type {Visit[]} */
let visits=[];
/** 두 사람 응원팀: rooms/{방}/meta/fans. 정하지 않았으면 '' @type {{a:Team|'',b:Team|''}} */
let fans={a:'',b:''};
/** @type {any} */
let visitCol=null;
/** @type {any} */
let photoCol=null;
/** @type {any} */
let fansRef=null;
/** 불러온 사진 (방문 id → data URL) @type {Record<string,string[]>} */
const photoCache={};
/** @type {Set<string>} 불러오는 중인 방문 */
const photoLoading=new Set();
let bOpen=false,vOpen=false,recOpen=false,fansOpen=false;
/** @type {'map'|'list'} */
let bTab='map';
/** @type {Park} 방문 기록 시트의 구장 */
let vPark='jamsil';
/** @type {string|null} 방문 기록 시트에서 고른 방문 */
let vSel=null;
/** @type {string|null} 방금 찍어서 애니메이션할 방문 */
let freshV=null;
const VK='stamp-visits',FK='stamp-fans',PK='stamp-photo-';
/** 사진 한 장 data URL의 최대 길이. Firestore 문서 한도(1MB) 안에 든다 */
const PMAX=700000;
const PNUM=3;

/** @param {unknown} n @param {number} max */
const int=(n,max)=>Math.max(0,Math.min(max,Math.floor(Number(n)||0)));
/** 저장된 값을 믿지 않고 모양을 맞춘다. 이상하면 null @param {any} o @returns {Visit|null} */
const cleanVisit=o=>{
  if(!o||typeof o!=='object'||!isPark(o.p)||!DRE.test(String(o.d||'')))return null;
  const pk=parkOf(o.p),h=isTeam(o.h)&&pk.t.includes(o.h)?o.h:pk.t[0],v=isTeam(o.v)&&o.v!==h?o.v:'';
  return {id:String(o.id||''),p:o.p,d:String(o.d),h,v,hs:int(o.hs,99),vs:int(o.vs,99),m:String(o.m||'').slice(0,100),n:int(o.n,PNUM),at:Number(o.at)||0};
};
/** @param {Visit|null} v @returns {v is Visit} */
const isVisit=v=>v!==null;
/** @param {any} o */
const cleanFans=o=>({a:isTeam(o?.a)?o.a:'',b:isTeam(o?.b)?o.b:''});
/** @param {Who} w */
const pname=w=>names[w]||w.toUpperCase();
/** 그 구장에 간 날들, 먼저 간 순 @param {Park} p */
const parkVisits=p=>visits.filter(x=>x.p===p).sort((a,b)=>a.d.localeCompare(b.d)||a.at-b.at);
/** 도장을 찍은 구장 수 */
const doneParks=()=>PARKS.filter(p=>visits.some(x=>x.p===p.k)).length;
/** 그 팀 홈구장인 사람들 @param {Park} p @returns {Who[]} */
const homeOf=p=>/** @type {Who[]} */(['a','b']).filter(w=>{const t=fans[w];return !!t&&parkOf(p).t.includes(t)});

/** 응원팀 기준 결과. '': 경기 기록 없음, x: 구경 @param {Visit} x @param {Team|''} t @returns {''|'w'|'l'|'d'|'x'} */
const resOf=(x,t)=>{
  if(!x.v||!t)return '';
  if(t!==x.h&&t!==x.v)return 'x';
  const a=t===x.h?x.hs:x.vs,b=t===x.h?x.vs:x.hs;
  return a>b?'w':a<b?'l':'d';
};
/** 두 사람 팀이 붙은 경기인지 @param {Visit} x */
const rivalOf=x=>!!(x.v&&fans.a&&fans.b&&fans.a!==fans.b&&[x.h,x.v].includes(fans.a)&&[x.h,x.v].includes(fans.b));
/** @param {''|'w'|'l'|'d'|'x'} r */
const resWord=r=>r==='w'?S.bpWin:r==='l'?S.bpLose:r==='d'?S.bpDraw:S.bpWatch;
/** 사람별 결과 칩과 맞대결 줄 @param {Visit} x @param {string} [cls] */
function resHtml(x,cls=''){
  let h='';
  if(rivalOf(x)){
    const ra=resOf(x,fans.a);
    h+=`<p class="rival"><span class="rtag">${S.bpRivalTag}</span>${esc(ra==='w'?S.bpRivalWin(pname('a')):ra==='l'?S.bpRivalWin(pname('b')):S.bpRivalDraw)}</p>`;
  }
  const chips=/** @type {Who[]} */(['a','b']).map(w=>{
    const t=fans[w],r=resOf(x,t);
    if(!t||!r)return '';
    return `<span><i class="dot" style="--cc:${WC[w]}"></i>${esc(pname(w))}${r==='x'?'':' · '+esc(S.teams[t].n)} <b class="r${r}">${resWord(r)}</b></span>`;
  }).join('');
  return h+(chips?`<div class="pres ${cls}">${chips}</div>`:'');
}

/** 구단 엠블럼 도장 @param {Team} t @param {{off?:boolean,r?:number,cls?:string}} [o] */
const bst=(t,o={})=>`<span class="bst${o.off?' off':''}${o.cls?' '+o.cls:''}" style="--tc:${TC[t]};--r:${o.off?0:o.r||0}deg"><img src="img/teams/${t}.png" alt=""></span>`;
/** 달력에 찍는 야구공 도장 @param {number} [r] */
const ballImp=(r=0)=>`<svg class="imp" viewBox="0 0 64 64" style="color:var(--c-ball);--r:${r}deg" aria-hidden="true"><use href="#s-ball"/></svg>`;
/** 2027-07-25 → 7월 25일 @param {string} d */
const bpMd=d=>{const [,m,dd]=d.split('-').map(Number);return S.bpDay(m,dd)};

/** 방문 기록과 응원팀을 불러온다. rd: Firestore 방 문서, null이면 이 기기에 저장 @param {any} rd */
function ballBoot(rd){
  if(!rd){
    try{visits=(JSON.parse(lsGet(VK)||'[]')||[]).map(cleanVisit).filter(isVisit)}catch(e){visits=[]}
    try{fans=cleanFans(JSON.parse(lsGet(FK)||'null'))}catch(e){}
    return;
  }
  visitCol=rd.collection('visits');photoCol=rd.collection('photos');fansRef=rd.collection('meta').doc('fans');
  visitCol.onSnapshot(/** @param {any} s */s=>{visits=s.docs.map(/** @param {any} x */x=>cleanVisit({...x.data(),id:x.id})).filter(isVisit);render()},()=>{});
  fansRef.onSnapshot(/** @param {any} s */s=>{if(s.exists){fans=cleanFans(s.data());render()}},()=>{});
}
/** 방문 한 번 저장. ph를 주면 사진도 바꾼다 @param {Visit} x @param {string[]|null} ph */
async function putVisit(x,ph){
  if(!visitCol){
    lsSet(VK,JSON.stringify(visits));
    if(ph)lsSet(PK+x.id,JSON.stringify(ph));
    return;
  }
  const {id,...data}=x;
  await visitCol.doc(id).set(data);
  if(ph)await Promise.all([0,1,2].map(i=>i<ph.length?photoCol.doc(id+'-'+i).set({v:id,i,s:ph[i],at:Date.now()}):photoCol.doc(id+'-'+i).delete()));
}
/** @param {string} id */
function dropPhotos(id){
  delete photoCache[id];
  if(!photoCol){try{localStorage.removeItem(PK+id)}catch(e){}return}
  [0,1,2].forEach(i=>Promise.resolve(photoCol.doc(id+'-'+i).delete()).catch(()=>{}));
}
/** 사진은 볼 때 불러온다 @param {Visit} x */
function loadPhotos(x){
  if(!x.n||photoCache[x.id]||photoLoading.has(x.id))return;
  /** @param {unknown} s */
  const ok=s=>typeof s==='string'&&s.startsWith('data:image/jpeg;base64,');
  if(!photoCol){
    try{const a=JSON.parse(lsGet(PK+x.id)||'[]');photoCache[x.id]=Array.isArray(a)?a.filter(ok):[]}catch(e){photoCache[x.id]=[]}
    return;
  }
  photoLoading.add(x.id);
  Promise.all(Array.from({length:x.n},(_,i)=>photoCol.doc(x.id+'-'+i).get()))
    .then(/** @param {any[]} ds */ds=>{photoCache[x.id]=ds.map(d=>d.exists?d.data().s:'').filter(ok)})
    .catch(()=>{})
    .finally(()=>{photoLoading.delete(x.id);if(vOpen)renderVisit();if(recOpen&&rEdit===x.id&&!rPhTouched){rPh=(photoCache[x.id]||[]).slice();renderRec()}});
}
/** 사진을 긴 쪽 1280px 이하 JPEG로 줄인다. PMAX보다 크면 더 줄인다 @param {File} f @returns {Promise<string>} */
async function shrink(f){
  const url=URL.createObjectURL(f);
  try{
    const img=new Image();img.src=url;await img.decode();
    const w=img.naturalWidth,h=img.naturalHeight;
    let s=Math.min(1,1280/Math.max(w,h));
    for(let k=0;k<5;k++,s*=.75){
      const c=document.createElement('canvas');c.width=Math.max(1,Math.round(w*s));c.height=Math.max(1,Math.round(h*s));
      const g=c.getContext('2d');if(!g)break;
      g.drawImage(img,0,0,c.width,c.height);
      for(const q of [.8,.65,.5]){const d=c.toDataURL('image/jpeg',q);if(d.length<=PMAX)return d}
    }
    throw new Error('too big');
  }finally{URL.revokeObjectURL(url)}
}

/** 머리글 버튼. render()가 부른다 */
function renderBp(){
  const n=doneParks();
  $('bpbt').textContent=S.bpBtn(n,PARKS.length);
  $('bpbtn').setAttribute('aria-label',S.bpBtnAria(n,PARKS.length));
  if(bOpen)renderBv();
  if(vOpen)renderVisit();
  if(fansOpen)renderFans();
}

// 지도와 목록
function renderBv(){
  const n=doneParks(),rec=visits.filter(x=>x.v);
  const st=/** @type {Who[]} */(['a','b']).map(w=>{
    const c={w:0,d:0,l:0};rec.forEach(x=>{const r=resOf(x,fans[w]);if(r==='w'||r==='d'||r==='l')c[r]++});return c;
  });
  let line=S.bpGames(visits.length);
  if(fans.a&&fans.b&&fans.a!==fans.b){
    const rv=rec.filter(rivalOf),wa=rv.filter(x=>resOf(x,fans.a)==='w').length,wb=rv.filter(x=>resOf(x,fans.b)==='w').length;
    line+=` · <strong>${esc(S.bpRival(pname('a'),wa,wb,pname('b')))}</strong>`;
  }
  const people=/** @type {Who[]} */(['a','b']).filter(w=>fans[w]);
  $('bsum').innerHTML=`<div class="bsn"><b>${n}<small> / ${PARKS.length}</small></b><span>${line}</span><i class="bbar" aria-hidden="true">${PARKS.map((_,i)=>`<i class="${i<n?'f':''}"></i>`).join('')}</i></div>`
    +`<div class="bfans">${people.length?people.map(w=>{const t=/** @type {Team} */(fans[w]),c=st[w==='a'?0:1];return `<span><i class="dot" style="--cc:${WC[w]}"></i>${esc(pname(w))} ${esc(S.teams[t].n)} <em>${esc(S.bpRecord(c.w,c.d,c.l))}</em></span>`}).join(''):`<p>${S.bpNoFans}</p>`}<button type="button" id="bfans">${people.length?S.change:S.bpSetFans}</button></div>`;
  $('btabs').innerHTML=/** @type {const} */([['map',S.tabMap],['list',S.tabList]]).map(([k,l])=>`<button type="button" role="tab" data-btab="${k}" aria-selected="${bTab===k}">${l}</button>`).join('');
  $('bmapw').hidden=bTab!=='map';$('blist').hidden=bTab!=='list';
  if(bTab==='map')renderMap();else renderList();
}
/** 구장 하나의 도장 정보 @param {typeof PARKS[number]} p @param {number} i */
function parkStamp(p,i){
  const pv=parkVisits(p.k),off=!pv.length;
  return {pv,off,team:off?p.t[0]:pv[0].h,r:PROT[i]};
}
function renderMap(){
  const dots=PARKS.filter(p=>!CAPITAL.includes(p.k)).map(p=>`<circle class="pdot" cx="${MX(p.lon).toFixed(1)}" cy="${MY(p.lat).toFixed(1)}" r="2.6"/>`).join('');
  let h=`<svg viewBox="0 0 353 450" aria-hidden="true"><path class="land" d="${LAND}"/><ellipse class="land" cx="158" cy="421" rx="25" ry="12"/><circle class="capc" cx="179" cy="113" r="20"/><path class="capc" d="M162 124L128 146"/><path class="lead" d="M284 281L262 312M314 283L318 312"/>${dots}</svg><div class="capbox">${S.capital}</div>`;
  PARKS.forEach((p,i)=>{
    const {pv,off,team,r}=parkStamp(p,i),nm=S.parks[p.k],hw=homeOf(p.k);
    const flag=hw.length?`<span class="bflag" style="--cc:${hw.length>1?'var(--ink)':WC[hw[0]]}">${esc(S.homeOf(hw.map(pname).join('·')))}</span>`:'';
    h+=`<button class="bpk${off?' off':''}" type="button" data-park="${p.k}" style="left:${(p.x/3.53).toFixed(2)}%;top:${(p.y/4.5).toFixed(2)}%" aria-label="${esc(S.bpParkAria(nm.n,pv.length))}">${flag}<span class="bstw">${bst(team,{off,r})}${pv.length>1?`<span class="bcnt">×${pv.length}</span>`:''}</span><span class="bpl">${esc(nm.s)}${off?'':' '+md(pv[0].d)}</span></button>`;
  });
  $('bmap').innerHTML=h;
}
function renderList(){
  const rows=PARKS.map((p,i)=>({p,...parkStamp(p,i)})).sort((a,b)=>Number(a.off)-Number(b.off));
  $('blist').innerHTML=rows.map(({p,pv,off,team})=>{
    const nm=S.parks[p.k],hw=homeOf(p.k);
    const sub=p.t.map(t=>S.teams[t].n).join(' · ')+(hw.length?' · '+S.homeOf(hw.map(pname).join('·')):'');
    const ds=pv.map(x=>md(x.d)),state=off?S.bpNotYet:(ds.length>3?ds.slice(-3).join(', ')+'…':ds.join(', '))+(pv.length>1?' · '+S.bpTimes(pv.length):'');
    return `<li><button class="bli${off?' off':''}" type="button" data-park="${p.k}">${bst(team,{off,cls:'sm'})}<span class="blm"><b>${esc(nm.n)}</b><span>${esc(sub)}</span></span><span class="bls">${esc(state)}</span></button></li>`;
  }).join('');
}
function openBv(){bOpen=true;renderBv();$('bv').classList.add('on');$('bv').scrollTop=0}
function closeBv(){bOpen=false;$('bv').classList.remove('on');render()}
const syncBVeil=()=>$('bveil').classList.toggle('on',vOpen||recOpen||fansOpen);
/** 지도나 목록에서 구장을 누르면: 간 곳은 기록, 안 간 곳은 도장 찍기 @param {Park} p */
function tapPark(p){if(parkVisits(p).length)openVisit(p);else openRec(p)}

// 방문 기록
/** @param {Park} p @param {string} [id] 고를 방문, 없으면 가장 최근 */
function openVisit(p,id){
  const pv=parkVisits(p);if(!pv.length)return;
  vPark=p;vSel=id&&pv.some(x=>x.id===id)?id:pv[pv.length-1].id;
  vOpen=true;renderVisit();syncBVeil();$('vsheet').classList.add('on');$('vsheet').scrollTop=0;
}
function closeVisit(){vOpen=false;$('vsheet').classList.remove('on');syncBVeil()}
function renderVisit(){
  const pv=parkVisits(vPark),x=pv.find(v=>v.id===vSel)||pv[pv.length-1];
  if(!x){closeVisit();return}
  vSel=x.id;loadPhotos(x);
  const nm=S.parks[vPark],hw=homeOf(vPark),[y,m,d]=x.d.split('-').map(Number);
  const ph=photoCache[x.id],fresh=freshV===x.id;freshV=null;
  const pics=x.n&&!ph?`<div class="vload">${S.bpPhotoLoad}</div>`
    :ph&&ph.length?`<div class="vpics${ph.length>1?' many':''}">${ph.map((s,i)=>`<img src="${esc(s)}" alt="${esc(S.bpPhotoAlt(nm.s,i+1))}">`).join('')}</div>`
    :'<div class="vnone"></div>';
  $('vbody').innerHTML=`<div class="vh"><h3 id="vst">${esc(nm.n)}</h3><span class="vsub">${hw.length?`<span class="bflag" style="--cc:${hw.length>1?'var(--ink)':WC[hw[0]]}">${esc(S.homeOf(hw.map(pname).join('·')))}</span>`:''}${S.bpVisits(pv.length)}</span></div>`
    +(pv.length>1?`<div class="vchips" role="tablist" aria-label="${esc(nm.s)}">${pv.map(v=>`<button type="button" role="tab" data-vid="${esc(v.id)}" aria-selected="${v.id===x.id}">${esc(md(v.d))}</button>`).join('')}</div>`:'')
    +`<div class="vpic${fresh?' fresh':''}">${pics}<span class="vst" role="img" aria-label="${esc(S.bpStampAria(S.teams[x.h].f,bpMd(x.d)))}">${bst(x.h,{r:-12,cls:'lg'})}<span class="vdp" style="--tc:${TC[x.h]}">${esc(md(x.d))}</span></span></div>`
    +`<p class="vdate">${esc(S.bpVisitDate(y,m,d,WD[new Date(y,m-1,d).getDay()]))}</p>`
    +(x.v?`<div class="vscore"><span><small>${S.bpAway}</small><b>${esc(S.teams[x.v].n)}</b></span><b>${x.vs} : ${x.hs}</b><span><small>${S.bpHome}</small><b>${esc(S.teams[x.h].n)}</b></span></div><div class="vres">${resHtml(x)}</div>`:'')
    +(x.m?`<p class="memo vmemo">${esc(x.m)}</p>`:'')
    +`<div class="vact"><button type="button" data-va="edit">${S.bpEdit}</button><button class="del" type="button" data-va="del">${S.bpDelete}</button></div>`
    +`<button class="done" type="button" data-va="again">${esc(S.bpAgain(nm.s))}</button><button class="done soft" type="button" data-va="close">${S.close}</button>`;
}
function deleteVisit(){
  const x=visits.find(v=>v.id===vSel);if(!x)return;
  visits=visits.filter(v=>v!==x);
  if(!parkVisits(x.p).length)closeVisit();
  render();
  if(visitCol)Promise.resolve(visitCol.doc(x.id).delete()).catch(()=>toast(S.delFail));else lsSet(VK,JSON.stringify(visits));
  // 사진은 되돌리기를 기다렸다가 지운다
  let undone=false;
  const t=setTimeout(()=>{if(!undone)dropPhotos(x.id)},6000);
  toast(S.bpDeleted(S.parks[x.p].s),S.undo,()=>{undone=true;clearTimeout(t);visits.push(x);render();putVisit(x,null).catch(()=>toast(S.saveFailNet))});
}

// 도장 찍기 (새로 찍기와 고치기)
/** @type {string|null} 고치는 방문 */
let rEdit=null;
/** @type {Park} */
let rPark='jamsil';
/** @type {Team} */
let rH='lg';
/** @type {Team|''} */
let rV='';
let rHs=0,rVs=0,rBusy=0,rPhTouched=false;
/** @type {string[]} */
let rPh=[];
/** @param {Park} [p] 고른 구장 @param {string} [editId] 고칠 방문 */
function openRec(p,editId){
  const x=editId?visits.find(v=>v.id===editId):null;
  if(vOpen)closeVisit();
  rEdit=x?x.id:null;rPhTouched=false;rBusy=0;
  if(x){
    rPark=x.p;rH=x.h;rV=x.v;rHs=x.hs;rVs=x.vs;field('rdate').value=x.d;field('rmemo').value=x.m;
    loadPhotos(x);rPh=(photoCache[x.id]||[]).slice();
  }else{
    rPark=p||(PARKS.find(q=>!parkVisits(q.k).length)||PARKS[0]).k;rH=parkOf(rPark).t[0];rV='';rHs=0;rVs=0;
    field('rdate').value=TODAY;field('rmemo').value='';rPh=[];
  }
  $('rpark').innerHTML=PARKS.map(q=>`<option value="${q.k}">${esc(S.parks[q.k].n)}</option>`).join('');
  recOpen=true;renderRec();syncBVeil();$('rsheet').classList.add('on');$('rsheet').scrollTop=0;
}
function closeRec(){recOpen=false;rEdit=null;$('rsheet').classList.remove('on');syncBVeil()}
function renderRec(){
  const pk=parkOf(rPark),nm=S.parks[rPark];
  field('rpark').value=rPark;
  $('rst').textContent=rEdit?S.bpEdit:S.bpStamp;
  $('rstamp').innerHTML=bst(rH,{r:-8,cls:'md'});
  $('rwill').textContent=S.bpWillStamp(`${nm.s} · ${S.teams[rH].n}`);
  $('rphmax').textContent=S.bpPhotoMax(PNUM);
  $('rphotos').innerHTML=rPh.map((s,i)=>`<span class="rph"><img src="${esc(s)}" alt="${esc(S.bpPhotoAlt(nm.s,i+1))}"><button type="button" data-rdel="${i}" aria-label="${esc(S.bpPhotoDel)}">×</button></span>`).join('')
    +(rPh.length+rBusy<PNUM?`<button class="radd" type="button" id="radd"${rBusy?' disabled':''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 8h3l2-3h6l2 3h3v11H4z" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round"/><circle cx="12" cy="13" r="3.4" fill="none" stroke="currentColor" stroke-width="1.8"/></svg>${rBusy?S.bpPhotoBusy:S.bpPhotoAdd}</button>`:'')
    +'<span class="rslot"></span>'.repeat(Math.max(0,PNUM-rPh.length-1-rBusy));
  const home=pk.t.length>1?`<select data-g="h" aria-label="${S.bpHomePick}">${pk.t.map(t=>`<option value="${t}"${t===rH?' selected':''}>${esc(S.teams[t].n)}</option>`).join('')}</select>`:`<b>${esc(S.teams[rH].n)}</b>`;
  const away=`<select data-g="v" aria-label="${S.bpAwayPick}"><option value="">${S.bpAwayPick} (${S.bpNoGame})</option>${TEAMS.filter(t=>t!==rH).map(t=>`<option value="${t}"${t===rV?' selected':''}>${esc(S.teams[t].n)}</option>`).join('')}</select>`;
  /** @param {'v'|'h'} k @param {number} n @param {string} t */
  const stp=(k,n,t)=>`<span class="stp"><button type="button" data-step="${k}-" aria-label="${esc(S.bpMinus(t))}">−</button><b>${n}</b><button type="button" data-step="${k}+" aria-label="${esc(S.bpPlus(t))}">+</button></span>`;
  /** @type {Visit} */
  const preview={id:'',p:rPark,d:'',h:rH,v:rV,hs:rHs,vs:rVs,m:'',n:0,at:0};
  $('rgame').innerHTML=`<div class="gt${rV?'':' nog'}"><span>${S.bpAway}</span>${away}${stp('v',rVs,rV?S.teams[rV].n:S.bpAway)}</div>`
    +`<div class="gt${rV?'':' nog'}"><span>${S.bpHome}</span>${home}${stp('h',rHs,S.teams[rH].n)}</div>`
    +`<div class="gres">${rV?resHtml(preview):''}</div>`;
  $('rsave').textContent=rEdit?S.save:S.bpSave(nm.s);
  $('rsave').toggleAttribute('disabled',rBusy>0);
}
/** @param {FileList|null} fl */
async function addPhotos(fl){
  const fs=Array.from(fl||[]).slice(0,PNUM-rPh.length);
  if(!fs.length)return;
  rBusy=fs.length;renderRec();
  for(const f of fs){
    try{const d=await shrink(f);if(recOpen&&rPh.length<PNUM){rPh.push(d);rPhTouched=true}}catch(e){toast(S.bpPhotoFail)}
    rBusy--;if(recOpen)renderRec();
  }
}
function saveRec(){
  if(rBusy)return;
  const d=field('rdate').value;
  if(!DRE.test(d)){toast(S.needDate);return}
  const old=rEdit?visits.find(v=>v.id===rEdit):null;
  const before=doneParks(),firstHere=!parkVisits(rPark).some(v=>v!==old);
  /** @type {Visit} */
  const x={id:old?old.id:rid(),p:rPark,d,h:rH,v:rV,hs:rV?rHs:0,vs:rV?rVs:0,m:field('rmemo').value.trim().slice(0,100),n:rPh.length,at:old?old.at:Date.now()};
  const phChanged=!old||rPhTouched||(x.n!==old.n&&!!photoCache[x.id]);
  if(old&&!phChanged)x.n=old.n;
  const prev=old?{...old}:null;
  if(old)Object.assign(old,x);else visits.push(x);
  if(phChanged)photoCache[x.id]=rPh.slice();
  const saved=old||x;
  closeRec();freshV=old?null:saved.id;render();
  openVisit(saved.p,saved.id);
  try{navigator.vibrate?.(20)}catch(e){}
  putVisit(saved,phChanged?rPh.slice():null).catch(()=>{
    if(prev)Object.assign(saved,prev);else visits=visits.filter(v=>v!==saved);
    render();toast(S.saveFailNet);
  });
  if(old)return;
  const after=doneParks(),nm=S.parks[x.p].s;
  toast(after===PARKS.length&&before<after?S.bpAll:firstHere?S.bpFirst(nm,after,PARKS.length):S.bpSaved(nm));
}

// 우리 응원팀
/** @type {{a:Team|'',b:Team|''}} */
let fSel={a:'',b:''};
function openFans(){
  if(!names.a||!names.b){toast(S.fansNeedNames);openWho();return}
  fSel={...fans};fansOpen=true;renderFans();syncBVeil();$('fsheet').classList.add('on');
}
function closeFans(){fansOpen=false;$('fsheet').classList.remove('on');syncBVeil()}
function renderFans(){
  $('frows').innerHTML=/** @type {Who[]} */(['a','b']).map(w=>{
    const t=fSel[w],hp=t?PARKS.find(p=>p.t.includes(t)):null;
    return `<div class="frow">${t?bst(t,{r:w==='a'?-8:6,cls:'md'}):'<span class="bst off md" style="--r:0deg"></span>'}<label><span class="fnm"><i class="dot" style="--cc:${WC[w]}"></i>${esc(pname(w))}</span><select data-fw="${w}"><option value="">${S.fansNone}</option>${TEAMS.map(x=>`<option value="${x}"${x===t?' selected':''}>${esc(S.teams[x].f)}</option>`).join('')}</select><small>${hp?esc(S.fansHome(S.parks[hp.k].n)):''}</small></label></div>`;
  }).join('');
}
function saveFans(){
  const prev=fans;fans={...fSel};closeFans();render();
  if(fansRef)Promise.resolve(fansRef.set({a:fans.a,b:fans.b,at:Date.now()})).catch(()=>{fans=prev;render();toast(S.saveFailNet)});
  else lsSet(FK,JSON.stringify(fans));
  toast(S.fansSaved);
}

/** 날짜 시트에 그날 직관 기록으로 가는 버튼. renderSheet()가 부른다 @param {string} d */
function renderBpDay(d){
  $('bpd').innerHTML=visits.filter(x=>x.d===d).map(x=>`<button class="bpd" type="button" data-bvid="${esc(x.id)}">${ballImp()}${esc(S.bpDayLink(S.parks[x.p].s))}</button>`).join('');
}
/** Esc: 맨 위에 열린 야구장 화면부터 닫는다. 닫았으면 true */
function escBallpark(){
  if(fansOpen)closeFans();else if(recOpen)closeRec();else if(vOpen)closeVisit();else if(bOpen)closeBv();else return false;
  return true;
}
/** 야구장 화면의 버튼 연결. main.js가 부른다 */
function wireBallpark(){
  $('bpbtn').onclick=()=>{if(ready)openBv()};
  $('bvclose').onclick=closeBv;
  $('bgo').onclick=()=>openRec();
  $('bsum').onclick=e=>{if(hit(e,'#bfans'))openFans()};
  $('btabs').onclick=e=>{const k=hit(e,'[data-btab]')?.dataset.btab;if(k==='map'||k==='list'){bTab=k;renderBv()}};
  $('bmapw').onclick=$('blist').onclick=e=>{const p=hit(e,'[data-park]')?.dataset.park;if(isPark(p))tapPark(p)};
  $('bveil').onclick=()=>{escBallpark()};
  $('vsheet').onclick=e=>{
    const c=hit(e,'[data-vid]');if(c?.dataset.vid){vSel=c.dataset.vid;renderVisit();return}
    const a=hit(e,'[data-va]')?.dataset.va;
    if(a==='close')closeVisit();
    else if(a==='edit'&&vSel)openRec(undefined,vSel);
    else if(a==='again')openRec(vPark);
    else if(a==='del')deleteVisit();
  };
  $('rcancel').onclick=closeRec;$('rsave').onclick=saveRec;
  $('rpark').onchange=()=>{
    const p=field('rpark').value;if(!isPark(p))return;
    rPark=p;const t=parkOf(p).t;if(!t.includes(rH))rH=t[0];if(rV===rH)rV='';renderRec();
  };
  $('rgame').onchange=e=>{
    const s=/** @type {HTMLSelectElement} */(e.target),v=s.value;
    if(s.dataset.g==='v'&&(v===''||isTeam(v)))rV=v;
    if(s.dataset.g==='h'&&isTeam(v)){rH=v;if(rV===rH)rV=''}
    renderRec();
  };
  $('rgame').onclick=e=>{
    const k=hit(e,'[data-step]')?.dataset.step;if(!k)return;
    const d=k[1]==='+'?1:-1;
    if(k[0]==='h')rHs=int(rHs+d,99);else rVs=int(rVs+d,99);
    renderRec();
  };
  $('rphotos').onclick=e=>{
    if(hit(e,'#radd')){$('rfile').click();return}
    const i=hit(e,'[data-rdel]')?.dataset.rdel;
    if(i!==undefined){rPh.splice(Number(i),1);rPhTouched=true;renderRec()}
  };
  $('rfile').onchange=()=>{const f=field('rfile');addPhotos(f.files).finally(()=>{f.value=''})};
  $('frows').onchange=e=>{
    const s=/** @type {HTMLSelectElement} */(e.target),w=s.dataset.fw,v=s.value;
    if((w==='a'||w==='b')&&(v===''||isTeam(v))){fSel[w]=v;renderFans()}
  };
  $('fsave').onclick=saveFans;
  $('bpd').onclick=e=>{
    const id=hit(e,'[data-bvid]')?.dataset.bvid,x=visits.find(v=>v.id===id);
    if(!x)return;
    closeSheet();openBv();openVisit(x.p,x.id);
  };
}
