// 금연 카드·메모 장면. 도장 시드를 js/store.js 에 직접 넣고 Firebase 없이 연다.
// 사용: require('./rqbuild').build(<출력 폴더>)
const fs=require('fs'),path=require('path');
const {buildScenes}=require('../../tests/lib');
const seed='items=[["2026-12-02","eat"],["2026-12-02","drink"],["2026-12-05","tteok"],["2026-12-06","drink"],["2026-12-06","taxi"],["2026-12-09","drink"]].map((a,i)=>({id:"t"+i,d:a[0],t:a[1],r:(i%5-2)*4,m:["마라탕 배달","치킨에 맥주 한 잔","신전떡볶이 포장","","막차 놓쳐서 택시","회사 회식"][i],at:i}));';
const clicks=id=>`setTimeout(()=>{"${id}".split(",").filter(Boolean).forEach(id=>document.getElementById(id).click());scrollTo(0,0)},300)`;
const scenes={
  main:clicks(''),quit:clicks('dday'),giveup:clicks('dday,giveup'),rest:clicks('dday,giveup,cfok'),
  cheer:clicks('dday,giveup,cfok,dday,giveup'),day:`setTimeout(()=>{document.querySelector('.day[data-d="2026-12-02"]').click();scrollTo(0,0)},300)`,
  year:`setTimeout(()=>{document.getElementById('yr').click();scrollTo(0,0)},300)`,
  hold:`setTimeout(()=>{document.querySelector('.tool[data-k="drink"]').click();scrollTo(0,0)},300)`,
  full:`setTimeout(()=>{document.querySelector('.day[data-d="2026-12-11"]').click();setTimeout(()=>{document.querySelector('[data-add="tteok"]').click();document.getElementById('done').click();document.querySelector('.day[data-d="2026-12-12"]').click();scrollTo(0,0)},100)},300)`,
  del:`setTimeout(()=>{document.querySelector('.day[data-d="2026-12-06"]').click();setTimeout(()=>{document.querySelector('[data-del]').click();scrollTo(0,0)},100)},300)`,
  restart:clicks('dday,giveup,cfok,dday,giveup,chok'),
  setup:'',
};
exports.build=out=>{
  buildScenes(out,Object.fromEntries(Object.entries(scenes).map(([k,js])=>[k,['<script>try{localStorage.clear()}catch(e){}</script>',js]])));
  const sp=path.join(out,'js','store.js');
  const j=fs.readFileSync(sp,'utf8').split('\r\n').join('\n'),a=j.indexOf('try{items=(JSON.parse(localStorage.getItem(LS)'),b=j.indexOf('catch(e){items=[]}',a);
  if(a<0||b<0)throw new Error('seed store');
  fs.writeFileSync(sp,j.slice(0,a)+seed+j.slice(b+18));
};
