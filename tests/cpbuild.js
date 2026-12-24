// 쿠폰북 장면. Firebase 없이 이 기기 저장(localStorage)으로 연다. 이름은 익명(하나·두리).
// 사용: require('./cpbuild.js').build(<출력 폴더>)
const {ROOM,buildScenes,at,c,q}=require('./lib');
const H=3600e3,D=864e5;
const coupons=[
  {id:'c1',n:'설거지 면제권',b:'하루 설거지는 내가 다 할게. 그릇이 산더미여도 괜찮아!',w:'금연 2주, 옆에서 응원해 줘서 고마워!',u:'2027-01-31',c:0,f:'b',at:-1*H,used:''},
  {id:'c2',n:'영화 고르기권',b:'이번 주말 영화는 네가 골라',w:'',u:'2026-12-20',c:2,f:'b',at:-5*D,used:''},
  {id:'c3',n:'떡볶이 사주기권',b:'먹고 싶은 날 말만 해, 내가 쏠게',w:'이번 달 떡볶이 1번으로 줄인 거 잘 참았어!',u:'2026-12-24',c:3,f:'a',at:-3*D,used:''},
  {id:'c4',n:'소원 들어주기권',b:'무엇이든 한 가지 들어줄게',w:'',u:'2026-12-31',c:1,f:'b',at:-8*D,used:''},
  {id:'c5',n:'늦잠 허락권',b:'주말 아침엔 깨우지 않기',w:'',u:'',c:4,f:'a',at:-9*D,used:''},
  {id:'c6',n:'마사지 10분권',b:'어깨 주물러 줄게',w:'',u:'2026-12-31',c:1,f:'b',at:-20*D,used:'2026-12-08'},
  {id:'c7',n:'치킨 쏘기권',b:'',w:'',u:'',c:3,f:'a',at:-30*D,used:'2026-11-30'},
  {id:'c8',n:'노래방 가기권',b:'',w:'',u:'2026-11-30',c:0,f:'b',at:-40*D,used:''},
];
const seedStamps=`[["2026-12-02","eat"],["2026-12-02","drink"],["2026-12-05","tteok"],["2026-12-06","drink"],["2026-12-06","taxi"],["2026-12-09","drink"]].map((a,i)=>({id:"t"+i,d:a[0],t:a[1],r:(i%5-2)*4,m:["마라탕 배달","치킨에 맥주 한 잔","떡볶이 포장","","막차 놓쳐서 택시","회사 회식"][i],at:i}))`;
const ls=(withMe)=>`<script>try{localStorage.clear();const n=Date.now();
localStorage.setItem('stamp-cal-v1',JSON.stringify(${seedStamps}));
localStorage.setItem('stamp-coupons',JSON.stringify(${JSON.stringify(coupons)}.map(c=>({...c,at:n+c.at}))));
localStorage.setItem('stamp-names',JSON.stringify({a:'하나',b:'두리'}));
localStorage.setItem('stamp-cseen-${ROOM}',String(n-2*${H}));
${withMe?`localStorage.setItem('stamp-me-${ROOM}','a');`:''}
}catch(e){}</script>`;
const fill=`const f=(i,v)=>{const e=document.getElementById(i);e.value=v;e.dispatchEvent(new Event('input'))};f('in','안마 30분권');f('ib','원할 때 언제든 어깨랑 다리 주물러 줄게');f('iw','금연 3주 축하해!');`;
const scenes={
  main:[ls(true),''],
  who:[ls(false),at(300,c('cbox'))],
  box:[ls(true),at(300,c('cbox'))],
  mine:[ls(true),at(300,c('cbox')+q('[data-tab="me"]'))],
  detail:[ls(true),at(300,c('cbox')+q('[data-cid="c1"]'))],
  used:[ls(true),at(300,c('cbox')+q('[data-cid="c1"]'))+at(500,c('cuse'))],
  given:[ls(true),at(300,c('cbox')+q('[data-cid="c3"]'))],
  issue:[ls(true),at(300,c('cbox')+c('cgive'))+at(500,fill+q('[data-col="1"]'))],
  dark:[ls(true),at(300,c('cbox'))],
  year:[ls(true),at(300,c('yr'))+at(450,"document.getElementById('yv').scrollTop=0")],
  darkdetail:[ls(true),at(300,c('cbox')+q('[data-cid="c6"]'))],
};
exports.build=out=>buildScenes(out,scenes);
