// @ts-check
// 1년 보기

let yearOpen=false,yv=now.getFullYear();
function renderYear(){
  $('yvt').textContent=S.year(yv);
  const yi=items.filter(i=>i.d.startsWith(yv+'-'));
  $('ytot').innerHTML=T.map(t=>`<div style="color:var(--c-${t.k})">${imp(t.k)}<b>${S.times(yi.filter(i=>i.t===t.k).length)}</b>${t.n}</div>`).join('');
  let h='';
  for(let m=0;m<12;m++){
    const mk=`${yv}-${pad(m+1)}`,mi=yi.filter(i=>i.d.startsWith(mk));
    const first=new Date(yv,m,1).getDay(),dim=new Date(yv,m+1,0).getDate();
    let cells='<i class="e"></i>'.repeat(first);
    for(let d=1;d<=dim;d++){
      const key=ymd(yv,m,d),ks=[...new Set(mi.filter(i=>i.d===key).map(i=>i.t))];
      const bg=ks.length===1?`background:var(--c-${ks[0]})`:ks.length?`background:conic-gradient(${ks.map((k,j)=>`var(--c-${k}) ${j/ks.length*360}deg ${(j+1)/ks.length*360}deg`).join(',')})`:'';
      cells+=`<i class="${key===TODAY?'td':''}${key>TODAY?' fu':''}" style="${bg}"></i>`;
    }
    cells+='<i class="e"></i>'.repeat(42-first-dim);
    const cnt=T.map(t=>{const c=mi.filter(i=>i.t===t.k).length;return `<span class="${c>t.lim?'ov':c?'':'z'}">${imp(t.k)}${c}/${t.lim}</span>`}).join('');
    const cur=yv===view.y&&m===view.m;
    h+=`<button class="mc${cur?' cur':''}" type="button" data-m="${m}" aria-label="${esc(S.monthAria(yv,m+1,mi.length))}"><h3>${S.month(m+1)}<small>${S.count(mi.length)}</small></h3><span class="mini">${cells}</span><span class="mcnt">${cnt}</span></button>`;
  }
  $('months').innerHTML=h;
}
function openYear(){yearOpen=true;yv=view.y;renderYear();$('yv').classList.add('on');$('yv').scrollTop=0;const c=$('months').querySelector('.cur');if(c&&c.getBoundingClientRect().bottom>innerHeight)c.scrollIntoView({block:'center'})}
function closeYear(){yearOpen=false;$('yv').classList.remove('on')}
