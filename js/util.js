// @ts-check
// 여러 파일이 함께 쓰는 도구: 항목 표, 날짜, 글자 처리, 도장 그림, 알림

/** @type {{k:Kind,lim:number}[]} 항목과 한 달 한도 */
const LIMITS=[{k:'eat',lim:5},{k:'drink',lim:8},{k:'tteok',lim:1},{k:'taxi',lim:2}];
const T=LIMITS.map(t=>({...t,...S.items[t.k]}));
const TM=/** @type {Record<Kind,typeof T[number]>} */(Object.fromEntries(T.map(t=>[t.k,t])));
/** @param {string} k @returns {k is Kind} */
const isKind=k=>Object.prototype.hasOwnProperty.call(TM,k);
const WD=S.weekdays;
/** id로 요소 찾기. index.html에 있는 id만 쓴다. @param {string} id */
const $=id=>/** @type {HTMLElement} */(document.getElementById(id));
/** 이벤트가 일어난 요소에서 selector에 맞는 가장 가까운 요소 @param {Event} e @param {string} sel */
const hit=(e,sel)=>/** @type {HTMLElement|null} */(/** @type {Element} */(e.target).closest(sel));
/** @param {number} n */
const pad=n=>String(n).padStart(2,'0');
/** @param {number} y @param {number} m 0부터 @param {number} d */
const ymd=(y,m,d)=>`${y}-${pad(m+1)}-${pad(d)}`;
let now=new Date();
let TODAY=ymd(now.getFullYear(),now.getMonth(),now.getDate());
/** innerHTML에 넣는 사용자 글자는 꼭 이걸 거친다 @param {unknown} s */
const esc=s=>String(s).replace(/[&<>"']/g,c=>/** @type {Record<string,string>} */({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'})[c]);
const rid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,8);
/** 찍힌 도장 그림 @param {Kind} k @param {number} [r] 기울기 @param {string} [cls] */
const imp=(k,r=0,cls='')=>`<svg class="imp ${cls}" viewBox="0 0 64 64" style="color:var(--c-${k});--r:${Number(r)||0}deg" aria-hidden="true"><use href="#s-${k}"/></svg>`;
/** 나무 도장 그림 @param {Kind} k */
const tool=k=>`<svg viewBox="0 0 80 94" aria-hidden="true"><circle cx="40" cy="15" r="12" fill="var(--wood)"/><circle cx="36" cy="11" r="4" fill="#fff" opacity=".35"/><rect x="34" y="24" width="12" height="20" rx="3" fill="var(--wood2)"/><rect x="11" y="42" width="58" height="32" rx="7" fill="var(--wood)"/><rect x="11" y="42" width="58" height="5" rx="2.5" fill="#fff" opacity=".25"/><circle cx="40" cy="58" r="12.5" fill="#fff"/><svg x="27.5" y="45.5" width="25" height="25" viewBox="0 0 64 64" style="color:var(--c-${k});--paper:#fff"><use href="#s-${k}"/></svg><rect x="13" y="74" width="54" height="9" rx="2.5" style="fill:var(--c-${k})"/></svg>`;
/** 'YYYY-MM-DD' → '12월 2일 (수)', short면 '2일 (수)' @param {string} d @param {boolean} [short] */
const label=(d,short)=>{const [y,m,dd]=d.split('-').map(Number),w=WD[new Date(y,m-1,dd).getDay()];return short?S.dateShort(dd,w):S.date(m,dd,w)};

let toastT=0;
/** 아래쪽 알림. btn을 주면 버튼이 생기고 누르면 fn이 불린다 @param {string} msg @param {string} [btn] @param {(()=>void)|null} [fn] */
function toast(msg,btn='',fn=null){
  $('tmsg').textContent=msg;$('tbtn').textContent=btn;$('tbtn').onclick=()=>{$('toast').classList.remove('on');fn&&fn()};
  $('toast').classList.add('on');clearTimeout(toastT);toastT=setTimeout(()=>$('toast').classList.remove('on'),btn?4500:2600);
}
/** 위쪽 안내 띠. 빈 글자면 숨긴다 @param {string} t */
function banner(t){$('banner').textContent=t;$('banner').classList.toggle('on',!!t)}
/** 쿠폰·이름·직관·응원팀·금연 기록 가운데 하나라도 못 불러왔는지 */
let partFailed=false;
/** 도장 말고 다른 기록을 못 불러왔을 때. 도장을 다 불러와도 안내 띠는 남는다 */
function loadPartFail(){partFailed=true;banner(S.loadFailPart)}
/** @param {string} k */
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return null}};
/** @param {string} k @param {string} v */
const lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
