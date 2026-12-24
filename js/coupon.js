// @ts-check
// 쿠폰북: 홈 화면 쿠폰함 카드, 쿠폰함, 쿠폰 보기와 사용, 쿠폰 주기, 이 휴대폰 주인과 두 사람 이름

/** 쿠폰 색. 흰 글자가 잘 보이는 진한 색만 쓴다 */
const CC=['#d42a6a','#2f6fdb','#13785a','#c2410c','#7a4fc9'];
/** @type {Coupon[]} */
let coupons=[];
/** 두 사람 이름: rooms/{방}/meta/names. 코드에는 넣지 않는다. t: 휴대폰 주인이 정해진 사람('', 'a', 'b', 'ab') */
let names={a:'',b:'',t:''};
/** @type {Who|null} 이 휴대폰 주인 (이 기기에만 기억) */
let me=null;
/** @type {any} Firestore 컬렉션 rooms/{방}/coupons, Firebase가 없으면 null */
let couponCol=null;
/** @type {any} Firestore 문서 rooms/{방}/meta/names */
let namesRef=null;
/** 쿠폰함이 열려 있는지 */
let cOpen=false;
/** @type {string|null} 열려 있는 쿠폰 */
let openC=null;
let issueOpen=false,whoOpen=false;
/** @type {'all'|'me'|'you'} 쿠폰함 탭 */
let cTab='all';
/** 쿠폰함을 마지막으로 본 시각. 이보다 늦게 받은 쿠폰이 새 쿠폰 */
let cSeen=0;
/** 이번에 쿠폰함을 열기 전의 cSeen: 쿠폰함 안의 NEW 표시용 */
let shownSince=0;
/** @type {string|null} 방금 써서 도장 애니메이션할 쿠폰 */
let freshUse=null;
const CK='stamp-coupons',NK='stamp-names';
const meKey=()=>'stamp-me-'+room,seenKey=()=>'stamp-cseen-'+room,autoKey=()=>'stamp-me-auto-'+room;

/** @param {unknown} v @returns {v is Who} */
const isWho=v=>v==='a'||v==='b';
/** @param {Who} w @returns {Who} */
const other=w=>w==='a'?'b':'a';
/** 저장된 값을 믿지 않고 모양을 맞춘다. 이상하면 null @param {any} o @returns {Coupon|null} */
const cleanCoupon=o=>{
  if(!o||typeof o!=='object')return null;
  const n=String(o.n||'').trim().slice(0,20),f=o.f;
  if(!n||!isWho(f))return null;
  const u=DRE.test(String(o.u||''))?String(o.u):'',used=DRE.test(String(o.used||''))?String(o.used):'';
  const c=Math.floor(Number(o.c));
  return {id:String(o.id||''),n,b:String(o.b||'').slice(0,200),w:String(o.w||'').slice(0,200),u,c:c>=0&&c<CC.length?c:0,f,at:Number(o.at)||0,used};
};
/** @param {Coupon|null} c @returns {c is Coupon} */
const isCoupon=c=>c!==null;
/** 'ba', 'a' 같은 글자를 '', 'a', 'b', 'ab' 중 하나로 @param {unknown} t */
const cleanTaken=t=>{const s=String(t||'');return (s.includes('a')?'a':'')+(s.includes('b')?'b':'')};
/** @param {any} o */
const cleanNames=o=>({a:String(o?.a||'').trim().slice(0,10),b:String(o?.b||'').trim().slice(0,10),t:cleanTaken(o?.t)});
/** 이름을 바로 반영하고 저장한다. 실패하면 되돌린다 @param {{a:string,b:string,t:string}} next */
function saveNames(next){
  const prev=names;names=next;
  if(namesRef)Promise.resolve(namesRef.set({a:next.a,b:next.b,t:next.t,at:Date.now()})).catch(()=>{names=prev;render();toast(S.saveFailNet)});
  else lsSet(NK,JSON.stringify(next));
}
/** 이 사람의 휴대폰이 정해졌다고 달력에 남긴다 @param {Who} w */
function claim(w){if(names.a&&names.b&&!names.t.includes(w))saveNames({...names,t:cleanTaken(names.t+w)})}
/** 이름이 바뀔 때마다: 주인이 정해진 휴대폰이면 달력에 남기고,
 *  아직 모르는 휴대폰인데 한 사람만 정해져 있으면 남은 사람으로 바로 정한다 */
function syncWho(){
  if(me){claim(me);return}
  if(!names.a||!names.b||names.t.length!==1)return;
  me=other(/** @type {Who} */(names.t));lsSet(meKey(),me);lsSet(autoKey(),'1');claim(me);
}

/** 보이는 이름: 이 휴대폰 주인은 '나' @param {Who} w */
const nm=w=>w===me?S.me:(names[w]||S.someone);
const otherName=()=>me?names[other(me)]||S.someone:S.someone;
/** 받은 사람이 나인지 @param {Coupon} c */
const toMe=c=>!!me&&c.f!==me;
/** @param {Coupon} c */
const expired=c=>!c.used&&!!c.u&&c.u<TODAY;
/** @param {Coupon} c */
const usable=c=>!c.used&&!expired(c);
/** 오늘부터 그날까지 며칠 @param {string} d YYYY-MM-DD */
const daysTo=d=>{const [y,m,dd]=d.split('-').map(Number);return Math.round((+new Date(y,m-1,dd)-+new Date(now.getFullYear(),now.getMonth(),now.getDate()))/864e5)};
/** 2026-12-14 → 12.14 @param {string} d */
const md=d=>{const [,m,dd]=d.split('-').map(Number);return m+'.'+dd};
/** 2026-12-14 → 2026년 12월 14일 @param {string} d */
const fullDate=d=>{const [y,m,dd]=d.split('-').map(Number);return S.fullDate(y,m,dd)};
/** 쓸 수 있는 쿠폰은 기한이 가까운 순, 기한 없는 쿠폰은 뒤로 @param {Coupon} a @param {Coupon} b */
const byDue=(a,b)=>(a.u||'9999').localeCompare(b.u||'9999')||b.at-a.at;
/** 다 쓴 쿠폰은 최근 것부터 @param {Coupon} a @param {Coupon} b */
const byDone=(a,b)=>(b.used||b.u).localeCompare(a.used||a.u)||b.at-a.at;

/** 사용 도장 그림 @param {string} d 사용한 날 @param {string} [cls] */
const usedMark=(d,cls='')=>`<svg class="umark ${cls}" viewBox="0 0 120 120" role="img" aria-label="${esc(S.usedAria(fullDate(d)))}"><g filter="url(#ink)"><circle cx="60" cy="60" r="54" style="fill:var(--paper);fill-opacity:.7" stroke="currentColor" stroke-width="5"/><circle cx="60" cy="60" r="46" fill="none" stroke="currentColor" stroke-width="1.6" stroke-dasharray="3 3"/><text x="60" y="${cls.includes('sm')?71:62}" text-anchor="middle" font-family="Jua,sans-serif" font-size="${cls.includes('sm')?36:30}" fill="currentColor">${esc(S.usedStamp)}</text><text class="ud" x="60" y="84" text-anchor="middle" font-family="Jua,sans-serif" font-size="13" fill="currentColor">${dotd(d)}</text></g></svg>`;

/** 쿠폰 한 장 (쿠폰함 목록, 쿠폰 주기 미리보기) @param {Coupon} c @param {boolean} [preview] */
function ticket(c,preview){
  const ex=expired(c),done=!!c.used||ex;
  const stub=done?`<b>${c.used?S.usedTag:S.expiredTag}</b><span>${md(c.used||c.u)}</span>`
    :c.u?`<b>${esc(S.validUntil(md(c.u)))}</b>${daysTo(c.u)<=7?`<span>${S.cLeft(daysTo(c.u))}</span>`:''}`:`<b>${S.noEnd}</b>`;
  const isNew=!preview&&!done&&toMe(c)&&c.at>shownSince;
  const inner=`<span class="tkm"><b>${esc(c.n)}${isNew?`<i class="new">${S.cNew}</i>`:''}</b>${!done&&c.b?`<span class="tkb">${esc(c.b)}</span>`:''}<span class="tkw">${esc(S.fromTo(nm(c.f),nm(other(c.f))))}</span></span><span class="tst">${stub}</span>${c.used?usedMark(c.used,'sm'):''}`;
  return preview?`<div class="tk" style="--cc:${CC[c.c]}">${inner}</div>`
    :`<li><button class="tk${done?' past':''}" type="button" data-cid="${esc(c.id)}" style="--cc:${CC[c.c]}">${inner}</button></li>`;
}

/** 쿠폰과 이름을 불러온다. rd: Firestore 방 문서, null이면 이 기기에 저장 @param {any} rd */
function couponBoot(rd){
  const m=lsGet(meKey());me=isWho(m)?m:null;
  cSeen=Number(lsGet(seenKey()))||0;
  if(!rd){
    try{coupons=(JSON.parse(lsGet(CK)||'[]')||[]).map(cleanCoupon).filter(isCoupon)}catch(e){coupons=[]}
    try{names=cleanNames(JSON.parse(lsGet(NK)||'null'))}catch(e){}
    syncWho();
    return;
  }
  couponCol=rd.collection('coupons');
  couponCol.onSnapshot(/** @param {any} s */s=>{coupons=s.docs.map(/** @param {any} x */x=>cleanCoupon({...x.data(),id:x.id})).filter(isCoupon);render()},loadPartFail);
  namesRef=rd.collection('meta').doc('names');
  namesRef.onSnapshot(/** @param {any} s */s=>{if(s.exists){names=cleanNames(s.data());syncWho();render()}},loadPartFail);
}
/** 쿠폰 한 장 저장 (새로 만들기와 고치기 모두) @param {Coupon} c */
function putCoupon(c){
  if(!couponCol){lsSet(CK,JSON.stringify(coupons));return Promise.resolve()}
  const {id,...data}=c;
  return Promise.resolve(couponCol.doc(id).set(data));
}
/** @param {string} id */
function delCoupon(id){
  if(!couponCol){lsSet(CK,JSON.stringify(coupons));return Promise.resolve()}
  return Promise.resolve(couponCol.doc(id).delete());
}

/** 머리글의 쿠폰함 버튼 (새 쿠폰 수). render()가 부른다 */
function renderCbox(){
  let sub=S.cbIntro,nw=0;
  if(me){
    const mine=coupons.filter(c=>toMe(c)&&usable(c));
    nw=mine.filter(c=>c.at>cSeen).length;
    sub=mine.length?S.cbHave(mine.length):S.cbNone;
  }
  $('cbcnt').textContent=me?S.sheets(coupons.filter(c=>toMe(c)&&usable(c)).length):'';
  $('cbnew').textContent=nw?String(nw):'';
  $('cbox').setAttribute('aria-label',S.cbAria(sub,nw?S.cbNew(nw):''));
  if(cOpen)renderCv();
  if(openC)renderC();
  if(issueOpen)renderIssue();
}

// 쿠폰함
function renderCv(){
  $('cvwho').innerHTML=me?`${esc(S.thisPhone(names[me]||S.me))} · <u>${S.change}</u>`:'';
  if(!me){$('ctabs').innerHTML='';$('cliveh').innerHTML='';$('clive').innerHTML='';$('cdoneh').innerHTML='';$('cdone').innerHTML='';return}
  /** @param {string} k @param {Coupon} c */
  const inTab=(k,c)=>k==='all'||(k==='me')===toMe(c);
  /** @type {[string,string][]} */
  const tabs=[['all',S.tabAll],['me',S.tabMine],['you',S.tabOther(otherName())]];
  $('ctabs').innerHTML=tabs.map(([k,l])=>`<button type="button" role="tab" data-tab="${k}" aria-selected="${cTab===k}">${esc(l)}</button>`).join('');
  const lv=coupons.filter(c=>usable(c)&&inTab(cTab,c)).sort(byDue),dn=coupons.filter(c=>!usable(c)&&inTab(cTab,c)).sort(byDone);
  $('cliveh').innerHTML=`${S.liveTitle}<span>${S.sheets(lv.length)}</span>`;
  $('clive').innerHTML=lv.length?lv.map(c=>ticket(c)).join(''):`<li><p class="empty">${esc(cTab==='me'?S.emptyMine(otherName()):cTab==='you'?S.emptyGiven(otherName()):S.emptyLive)}</p></li>`;
  $('cdoneh').innerHTML=dn.length?`${S.doneTitle}<span>${S.sheets(dn.length)}</span>`:'';
  $('cdone').innerHTML=dn.map(c=>ticket(c)).join('');
  $('cgivet').textContent=S.give(otherName());
}
function openCv(){
  cOpen=true;shownSince=cSeen;markSeen();
  renderCv();$('cv').classList.add('on');$('cv').scrollTop=0;
  if(!me)openWho();
  else if(lsGet(autoKey())){lsSet(autoKey(),'');toast(S.autoSet(names[me]),S.change,openWho)}
}
function closeCv(){cOpen=false;markSeen();$('cv').classList.remove('on');render()}
const markSeen=()=>{cSeen=Date.now();lsSet(seenKey(),String(cSeen))};
const syncVeil=()=>$('cveil').classList.toggle('on',!!openC||issueOpen||whoOpen);

// 쿠폰 보기
/** @param {string} id */
function openCoupon(id){openC=id;renderC();syncVeil();$('csheet').classList.add('on')}
function closeC(){openC=null;$('csheet').classList.remove('on');syncVeil()}
function renderC(){
  const c=coupons.find(x=>x.id===openC);
  if(!c||!me){closeC();return}
  const ex=expired(c),live=usable(c),fromMe=c.f===me,d=new Date(c.at);
  $('ctk').style.setProperty('--cc',CC[c.c]);
  $('ctk').classList.toggle('used',!!c.used);
  $('ctn').textContent=c.n;
  $('ctf').textContent=S.fromLine(nm(c.f),nm(other(c.f)),fromMe,S.md(d.getMonth()+1,d.getDate()));
  $('ctb').textContent=c.b||S.noBody;
  $('cmark').innerHTML=c.used?usedMark(c.used,freshUse===c.id?'fresh':''):'';
  freshUse=null;
  const left=c.u?daysTo(c.u):0;
  $('cdl').innerHTML=`<dt>${S.validTitle}</dt><dd>${c.u?esc(S.validUntil(fullDate(c.u))):S.noEnd}${live&&c.u?` <span class="soon">· ${S.cLeft(left)}</span>`:''}</dd>`
    +(c.used||ex?`<dt>${S.usedTitle}</dt><dd class="${c.used?'usd':'mt'}">${c.used?esc(S.withYear(c.used.slice(0,4),label(c.used))):S.expiredTag}</dd>`:'');
  $('cwhy').hidden=!c.w;
  $('cwhyh').textContent=S.whyBy(nm(c.f),fromMe);
  $('cwhyt').textContent=c.w;
  $('cuse').hidden=!(toMe(c)&&live);
  $('cnote').textContent=toMe(c)&&live?S.useNote(S.md(now.getMonth()+1,now.getDate())):fromMe&&live?S.onlyThey(nm(other(c.f))):'';
  $('cdel').hidden=!fromMe;
}
/** 사용하기: 오늘이 사용한 날로 남는다 */
function useCoupon(){
  const c=coupons.find(x=>x.id===openC);
  if(!c||!toMe(c)||!usable(c))return;
  c.used=TODAY;freshUse=c.id;render();
  try{navigator.vibrate?.(20)}catch(e){}
  putCoupon(c).catch(()=>{c.used='';render();toast(S.saveFailNet)});
  toast(S.usedMsg(c.n),S.undo,()=>{const x=coupons.find(y=>y.id===c.id)||c;x.used='';render();putCoupon(x).catch(()=>toast(S.saveFailNet))});
}
/** 준 사람만 지울 수 있다 */
function deleteCoupon(){
  const c=coupons.find(x=>x.id===openC);
  if(!c||c.f!==me)return;
  coupons=coupons.filter(x=>x!==c);closeC();render();
  delCoupon(c.id).catch(()=>toast(S.delFail));
  toast(S.cDeleted(c.n),S.undo,()=>{coupons.push(c);render();putCoupon(c).catch(()=>toast(S.saveFailNet))});
}

// 쿠폰 주기
/** @type {'w1'|'m1'|'m3'|'no'|'pick'} */
let iPer='m1';
let iCol=0;
/** @param {string} id */
const field=id=>/** @type {HTMLInputElement} */($(id));
/** 고른 기간의 마지막 날. 기한 없음이면 '' */
function untilFor(){
  if(iPer==='no')return '';
  if(iPer==='pick')return field('idate').value;
  const d=new Date(now.getFullYear(),now.getMonth(),now.getDate());
  if(iPer==='w1')d.setDate(d.getDate()+7);else d.setMonth(d.getMonth()+(iPer==='m1'?1:3));
  return ymd(d.getFullYear(),d.getMonth(),d.getDate());
}
function openIssue(){
  if(!me)return;
  iPer='m1';iCol=0;['in','ib','iw','idate'].forEach(id=>field(id).value='');
  issueOpen=true;renderIssue();syncVeil();$('isheet').classList.add('on');$('isheet').scrollTop=0;
  setTimeout(()=>field('in').focus(),300);
}
function closeIssue(){issueOpen=false;$('isheet').classList.remove('on');syncVeil()}
function renderIssue(){
  if(!me)return;
  $('ist').textContent=S.issueTitle(otherName());
  const P=/** @type {const} */(['w1','m1','m3','no','pick']);
  $('pers').innerHTML=P.map(k=>`<button type="button" data-per="${k}" aria-pressed="${iPer===k}">${S.periods[k]}</button>`).join('');
  field('idate').hidden=iPer!=='pick';field('idate').min=TODAY;
  const u=untilFor();
  $('iuntil').textContent=iPer==='no'?S.anyTime:u?S.validUntil(fullDate(u)):S.pickDate;
  $('sws').innerHTML=CC.map((h,i)=>`<button type="button" data-col="${i}" aria-pressed="${iCol===i}" aria-label="${S.colors[i]}" style="--cc:${h}"></button>`).join('');
  renderPreview();
}
function renderPreview(){
  if(!me)return;
  $('iprev').innerHTML=ticket({id:'',n:field('in').value.trim()||S.previewName,b:field('ib').value.trim(),w:'',u:untilFor(),c:iCol,f:me,at:Date.now(),used:''},true);
}
function sendCoupon(){
  if(!me)return;
  const n=field('in').value.trim(),u=untilFor();
  if(!n){toast(S.needName);field('in').focus();return}
  if(iPer==='pick'&&!u){toast(S.needDate);return}
  if(u&&u<TODAY){toast(S.pastDate);return}
  /** @type {Coupon} */
  const c={id:rid(),n:n.slice(0,20),b:field('ib').value.trim().slice(0,200),w:field('iw').value.trim().slice(0,200),u,c:iCol,f:me,at:Date.now(),used:''};
  coupons.push(c);closeIssue();render();
  putCoupon(c).catch(()=>{coupons=coupons.filter(x=>x!==c);render();toast(S.saveFailNet)});
  toast(S.sent(otherName()));
}

// 이 휴대폰 주인과 두 사람 이름
/** @type {Who|null} 저장하기 전에 고른 주인 */
let wSel=null;
function openWho(){
  whoOpen=true;wSel=me;field('wna').value=names.a;field('wnb').value=names.b;
  renderWho();syncVeil();$('wsheet').classList.add('on');
  if(!names.a)setTimeout(()=>field('wna').focus(),300);
}
function closeWho(){whoOpen=false;$('wsheet').classList.remove('on');syncVeil();if(!me&&cOpen)closeCv()}
function renderWho(){
  /** @type {Who[]} */(['a','b']).forEach(w=>{
    $('wav'+w).textContent=field('wn'+w).value.trim().slice(0,1)||'?';
    $('wme'+w).setAttribute('aria-pressed',String(wSel===w));
  });
}
function saveWho(){
  const a=field('wna').value.trim().slice(0,10),b=field('wnb').value.trim().slice(0,10);
  if(!a||!b){toast(S.needNames);return}
  if(a===b){toast(S.sameNames);return}
  if(!wSel){toast(S.needMe);return}
  const t=cleanTaken(names.t+wSel);
  if(a!==names.a||b!==names.b||t!==names.t)saveNames({a,b,t});
  me=wSel;lsSet(meKey(),me);lsSet(autoKey(),'');
  whoOpen=false;$('wsheet').classList.remove('on');syncVeil();render();
  toast(S.whoSaved(names[me]));
}

/** Esc: 맨 위에 열린 쿠폰 화면부터 닫는다. 닫았으면 true */
function escCoupons(){
  if(whoOpen)closeWho();else if(issueOpen)closeIssue();else if(openC)closeC();else if(cOpen)closeCv();else return false;
  return true;
}
/** 쿠폰 화면의 버튼 연결. main.js가 부른다 */
function wireCoupons(){
  $('cbox').onclick=()=>{if(ready)openCv()};
  $('cvclose').onclick=closeCv;
  $('cvwho').onclick=openWho;
  $('cgive').onclick=openIssue;
  $('ctabs').onclick=e=>{const b=hit(e,'[data-tab]'),k=b?.dataset.tab;if(k==='all'||k==='me'||k==='you'){cTab=k;renderCv()}};
  $('clive').onclick=$('cdone').onclick=e=>{const b=hit(e,'[data-cid]');if(b?.dataset.cid)openCoupon(b.dataset.cid)};
  $('cveil').onclick=()=>{if(whoOpen)closeWho();else if(issueOpen)closeIssue();else closeC()};
  $('cuse').onclick=useCoupon;$('cdel').onclick=deleteCoupon;$('cclose').onclick=closeC;
  $('icancel').onclick=closeIssue;$('isend').onclick=sendCoupon;
  $('pers').onclick=e=>{const k=hit(e,'[data-per]')?.dataset.per;if(k==='w1'||k==='m1'||k==='m3'||k==='no'||k==='pick'){iPer=k;renderIssue();if(k==='pick')field('idate').focus()}};
  $('sws').onclick=e=>{const k=Number(hit(e,'[data-col]')?.dataset.col);if(k>=0&&k<CC.length){iCol=k;renderIssue()}};
  ['in','ib'].forEach(id=>field(id).addEventListener('input',renderPreview));
  field('idate').addEventListener('change',renderIssue);
  $('wsave').onclick=saveWho;
  ['wna','wnb'].forEach(id=>field(id).addEventListener('input',renderWho));
  $('wmea').onclick=()=>{wSel='a';renderWho()};$('wmeb').onclick=()=>{wSel='b';renderWho()};
}
