// @ts-check
// 달력 화면: 남은 횟수, 날짜 칸, 기록 목록, 도장 상자, 날짜 시트

let view={y:now.getFullYear(),m:now.getMonth()};
/** @type {Item[]} 모든 도장 */
let items=[];
/** @type {Kind|null} 집어 든 도장 */
let hold=null;
/** 기록을 다 불러왔는지 */
let ready=false;
/** @type {Store} boot()에서 정해진다 */
let store;
/** @type {{d:string,focusId?:string}|null} 열려 있는 날짜 시트 */
let openD=null;
/** @type {string|null} 방금 찍어서 애니메이션할 도장 */
let freshId=null;

const monthKey=()=>`${view.y}-${pad(view.m+1)}`;
const monthItems=()=>items.filter(i=>i.d.startsWith(monthKey())).sort((a,b)=>a.d.localeCompare(b.d)||a.at-b.at);
/** @param {string} d */
const dayItems=d=>items.filter(i=>i.d===d).sort((a,b)=>a.at-b.at);
function render(){
  const isNow=view.y===now.getFullYear()&&view.m===now.getMonth();
  $('ttl').textContent=S.monthTitle(view.m+1);
  $('yrt').textContent=S.year(view.y);
  renderDday();
  renderCbox();
  renderBp();
  if(yearOpen)renderYear();
  $('tdy').setAttribute('aria-label',isNow?S.todaySee:S.todayBack);
  const mi=monthItems();
  $('chips').innerHTML=T.map(t=>{
    const c=mi.filter(i=>i.t===t.k).length,o=c>t.lim;
    const st=c<t.lim?S.left(t.lim-c):c===t.lim?S.monthDone:S.over(c-t.lim);
    const pips=Array.from({length:Math.max(t.lim,c)},(_,i)=>`<i class="${i<Math.min(c,t.lim)?'f':i>=t.lim?'x':''}"></i>`).join('');
    return `<button class="chip${o?' over':''}" type="button" data-k="${t.k}" style="color:var(--c-${t.k})" aria-label="${esc(S.chipAria(t.n,c,t.lim))}">${imp(t.k)}<b style="color:var(--ink)">${t.n}<span>${c} / ${t.lim}</span></b><span class="st">${st}</span><span class="pips">${pips}</span></button>`;
  }).join('');
  const first=new Date(view.y,view.m,1).getDay(),dim=new Date(view.y,view.m+1,0).getDate();
  let h='';
  for(let i=0;i<first;i++)h+='<button class="day" type="button" disabled aria-hidden="true"></button>';
  for(let d=1;d<=dim;d++){
    const key=ymd(view.y,view.m,d),di=dayItems(key),dv=visits.filter(x=>x.d===key),wd=(first+d-1)%7,all=di.length+dv.length,n=Math.min(all,4);
    const ink=dv.slice(0,4).map((x,j)=>ballImp((j%2?1:-1)*6)).join('')+di.slice(0,Math.max(0,4-dv.length)).map(i=>imp(i.t,i.r,i.id===freshId?'fresh':'')).join('');
    const names=[...dv.map(x=>S.bpCalAria(S.parks[x.p].s)),...di.map(i=>TM[i.t].n)].join(', ');
    h+=`<button class="day${wd===0?' sun':wd===6?' sat':''}${key===TODAY?' tdy':''}" type="button" data-d="${key}" aria-label="${esc(S.dayAria(d,names))}"><span class="dn">${d}</span><span class="inks n${n}">${ink}</span>${all>4?`<span class="more">+${all-4}</span>`:''}</button>`;
  }
  for(let i=(first+dim)%7;i&&i<7;i++)h+='<button class="day" type="button" disabled aria-hidden="true"></button>';
  $('grid').innerHTML=h;
  freshId=null;
  $('logt').textContent=S.logTitle(view.m+1,mi.length);
  $('log').innerHTML=mi.length?mi.slice().reverse().map(i=>`<li><button type="button" data-d="${i.d}" data-id="${esc(i.id)}"><span class="ld">${esc(label(i.d,true))}</span>${imp(i.t,i.r)}<span class="lm"><b>${TM[i.t].n}</b><br>${i.m?esc(i.m):`<em>${S.noMemo}</em>`}</span></button></li>`).join(''):`<li><p class="empty">${ready?S.logEmpty:S.logLoading}</p></li>`;
  renderTray();
  if(openD)renderSheet();
}
function renderTray(){
  const ym=monthKey();
  if(hold&&full(hold,ym))hold=null;
  $('tools').innerHTML=T.map(t=>`<button class="tool${full(t.k,ym)?' full':''}" type="button" data-k="${t.k}" aria-pressed="${hold===t.k}" style="color:var(--c-${t.k})" ${ready&&!full(t.k,ym)?'':'disabled'} aria-label="${t.n}${full(t.k,ym)?S.usedUpAria:''}"><i class="pad"></i>${tool(t.k)}<span style="color:var(--ink)" data-end="${S.usedUp}">${t.n}</span></button>`).join('');
  document.body.classList.toggle('holding',!!hold);
  if(hold)document.body.style.setProperty('--hold',`var(--c-${hold})`);
  $('hint').innerHTML=!ready?S.loading:hold?`<span>${S.holding(`<b style="color:var(--c-${hold})">${TM[hold].n}</b>`)}</span><button type="button" id="drop">${S.drop}</button>`:S.hintIdle;
}
/** 그 달(YYYY-MM)에 찍은 횟수 @param {Kind} k @param {string} ym */
const used=(k,ym)=>items.filter(i=>i.t===k&&i.d.slice(0,7)===ym).length;
/** @param {Kind} k @param {string} ym */
const full=(k,ym)=>used(k,ym)>=TM[k].lim;
/** @param {Kind} k @param {string} ym */
const fullMsg=(k,ym)=>S.fullMsg(TM[k].n,Number(ym.slice(5)),TM[k].lim);
/** 도장 집기/내려놓기 @param {Kind} k */
function pick(k){if(hold!==k&&full(k,monthKey())){toast(fullMsg(k,monthKey()));return}hold=hold===k?null:k;renderTray();try{navigator.vibrate?.(8)}catch(e){}}

/** 들고 있는 도장을 날짜에 찍는다 @param {string} d @param {HTMLElement} [cell] 찍는 칸 (날아가는 연출용) */
function stamp(d,cell){
  const k=hold;
  if(!k)return;
  hold=null;
  if(full(k,d.slice(0,7))){toast(fullMsg(k,d.slice(0,7)));renderTray();return}
  /** @type {Item} */
  const it={id:rid(),d,t:k,m:'',r:Math.round(Math.random()*24-12),at:Date.now()};
  const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches;
  const commit=()=>{
    items.push(it);freshId=it.id;render();
    try{navigator.vibrate?.(20)}catch(e){}
    store.add(it).catch(()=>toast(S.saveFailEdit));
    const t=TM[k],c=items.filter(i=>i.t===k&&i.d.slice(0,7)===d.slice(0,7)).length;
    toast(S.stamped(t.n,c,t.lim),S.writeMemo,()=>openDay(d,it.id));
  };
  if(reduce||!cell){commit();return}
  const r=cell.getBoundingClientRect(),f=document.createElement('div');
  f.className='fly';f.innerHTML=tool(k);
  f.style.left=(r.left+r.width/2)+'px';f.style.top=(r.top+r.height/2+20)+'px';
  document.body.appendChild(f);renderTray();
  setTimeout(commit,270);setTimeout(()=>f.remove(),700);
}

/** 날짜 시트 열기. focusId를 주면 그 도장의 메모 칸에 커서 @param {string} d @param {string} [focusId] */
function openDay(d,focusId){
  openD={d,focusId};renderSheet();
  $('veil').classList.add('on');$('sheet').classList.add('on');
  if(focusId)setTimeout(()=>$('m-'+focusId)?.focus(),300);
}
const memoBoxes=()=>/** @type {NodeListOf<HTMLTextAreaElement>} */(document.querySelectorAll('#ents textarea'));
function renderSheet(){
  if(!openD)return;
  const {d,focusId}=openD,di=dayItems(d);
  renderBpDay(d);
  $('sht').innerHTML=`${esc(label(d))}<small style="font:14px 'Gowun Dodum',sans-serif;color:var(--mute)">${S.count(di.length)}</small>`;
  /** @type {Record<string,string>} 다시 그려도 쓰던 메모가 지워지지 않게 */
  const keep={};memoBoxes().forEach(t=>keep[t.dataset.id||'']=t.value);
  $('ents').innerHTML=di.length?di.map(i=>`<div class="ent${i.id===focusId?' hi':''}" style="--hold:var(--c-${i.t})">${imp(i.t,i.r)}<div class="eh"><span style="color:var(--c-${i.t})">${TM[i.t].n} <small>${i.at?S.stampedAt(new Date(i.at).toLocaleTimeString(S.locale,{hour:'numeric',minute:'2-digit'})):''}</small></span><button class="del" type="button" data-del="${esc(i.id)}">${S.del}</button></div><textarea id="m-${esc(i.id)}" data-id="${esc(i.id)}" maxlength="300" placeholder="${esc(TM[i.t].ph)}" aria-label="${esc(S.memoAria(TM[i.t].n))}"></textarea></div>`).join(''):`<p class="empty">${S.dayEmpty}</p>`;
  di.forEach(i=>{const t=/** @type {HTMLTextAreaElement|null} */(document.getElementById('m-'+i.id));if(t)t.value=i.id in keep?keep[i.id]:i.m});
  $('adds').innerHTML=T.map(t=>{const f=full(t.k,d.slice(0,7));return `<button type="button" data-add="${t.k}" ${f?'disabled':''}>${imp(t.k)}${f?t.n+' '+S.usedUp:t.n}</button>`}).join('');
}
function saveMemos(){
  memoBoxes().forEach(t=>{
    const it=items.find(i=>i.id===t.dataset.id),v=t.value.trim().slice(0,300);
    if(it&&it.m!==v){it.m=v;store.update(it.id,{m:v}).catch(()=>toast(S.memoFail))}
  });
}
function closeSheet(){
  if(!openD)return;
  saveMemos();openD=null;
  $('veil').classList.remove('on');$('sheet').classList.remove('on');render();
}
/** n달 앞뒤로 @param {number} n */
function shift(n){view.m+=n;if(view.m<0){view.m=11;view.y--}if(view.m>11){view.m=0;view.y++}render()}
