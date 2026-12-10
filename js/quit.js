// @ts-check
// 금연 디데이: 카드, 상세 시트, 포기 확인, 다시 도전

/** @type {Quit} */
let quit={from:'2026-11-25',n:1,p:false,ps:''};
/** @type {any} Firestore 문서 rooms/{방}/meta/quit, Firebase가 없으면 null */
let quitRef=null;
const QK='stamp-quit';
const DRE=/^\d{4}-\d{2}-\d{2}$/;
/** 저장된 값을 믿지 않고 모양을 맞춘다 @param {any} o @returns {Quit|null} */
const cleanQuit=o=>o&&DRE.test(String(o.from))?{from:String(o.from),n:Math.max(1,Math.floor(Number(o.n)||1)),p:o.p===true,ps:DRE.test(String(o.ps||''))?String(o.ps):''}:null;
/** 2026-11-25 → 2026.11.25 @param {string} d */
const dotd=d=>d.replace(/-/g,'.');
/** 시작일이 1일째 */
const quitDays=()=>{const [y,m,d]=quit.from.split('-').map(Number);return Math.round((+new Date(now.getFullYear(),now.getMonth(),now.getDate())-+new Date(y,m-1,d))/864e5)+1};
/** 기념일 (일) */
const MS=[7,14,30,50,100,150,200,300,365,500,730,1000,1095,1460,1500,1825,2000,2500,3000,3650];
const msl=S.milestone;
function renderDday(){
  if(qOpen)renderQuit();
  $('dday').classList.toggle('rest',quit.p);
  if(quit.p){
    $('dnum').textContent=S.resting;
    $('dfrom').textContent=S.restSince(quit.ps&&dotd(quit.ps));
    $('dgoal').textContent=S.again;$('dleft').textContent='';
    return;
  }
  const days=quitDays();
  $('dfrom').textContent=S.since(dotd(quit.from),quit.n);
  if(days<1){$('dnum').textContent='D-'+(1-days);$('dgoal').textContent=S.soon;$('dleft').textContent='';$('dfill').style.width='0%';return}
  $('dnum').textContent=S.dayN(days.toLocaleString(S.locale));
  const nx=MS.find(n=>n>=days)||Math.ceil((days+1)/1000)*1000,pv=[0,...MS].filter(n=>n<nx).pop()??0;
  $('dgoal').textContent=nx===days?S.reached(msl(nx)):S.until(msl(nx));
  $('dleft').textContent=nx===days?'':S.daysLeft(nx-days);
  $('dfill').style.width=(nx===days?100:Math.round((days-pv)/(nx-pv)*100))+'%';
}
let qOpen=false;
function renderQuit(){
  $('qtop').classList.toggle('rest',quit.p);
  $('giveup').classList.toggle('again',quit.p);
  $('giveup').textContent=quit.p?S.again:S.giveUp;
  $('qms').hidden=quit.p;
  if(quit.p){
    $('qdays').textContent=S.resting;
    $('qmeta').textContent=S.restMeta(quit.ps&&dotd(quit.ps),quit.n);
    return;
  }
  const days=quitDays();
  $('qdays').textContent=days<1?'D-'+(1-days):S.dayN(days.toLocaleString(S.locale));
  $('qmeta').textContent=S.quitMeta(dotd(quit.from),quit.n);
  const nx=MS.find(n=>n>days);
  $('qms').innerHTML=MS.slice(0,9).map(n=>`<li class="${n<=days?'ok':n===nx?'nx':''}">${msl(n)}</li>`).join('');
}
function openQuit(){qOpen=true;renderQuit();$('veil').classList.add('on');$('qsheet').classList.add('on')}
function closeQuit(){qOpen=false;$('qsheet').classList.remove('on');if(!openD)$('veil').classList.remove('on')}
function openCf(){$('cf').classList.add('on');setTimeout(()=>$('cfno').focus(),50)}
function closeCf(){$('cf').classList.remove('on')}
/** 바로 화면에 반영하고 저장한다. 저장에 실패하면 prev로 되돌린다 @param {Quit} next @param {Quit} prev */
function saveQuit(next,prev){
  quit=next;render();
  if(quitRef)Promise.resolve(quitRef.set({from:next.from,n:next.n,p:next.p,ps:next.ps,at:Date.now()})).catch(()=>{quit=prev;render();toast(S.saveFailNet)});
  else lsSet(QK,JSON.stringify(next));
}
/** 금연 포기 → 휴식중 */
function giveUp(){
  const prev={...quit};
  closeCf();closeQuit();
  saveQuit({...quit,p:true,ps:TODAY},prev);
  toast(S.rested);
}
/** 다시 도전 → 오늘부터 1일째 */
function restart(){
  const prev={...quit},next={from:TODAY,n:quit.n+1,p:false,ps:''};
  closeQuit();clearTimeout(toastT);$('toast').classList.remove('on');
  saveQuit(next,prev);
  $('chsub').textContent=S.restartSub(dotd(TODAY),next.n);
  $('cheer').classList.add('on');setTimeout(()=>$('chok').focus(),50);
}
