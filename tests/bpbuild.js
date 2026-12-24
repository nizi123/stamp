// 야구장 도장깨기 장면. Firebase 없이 이 기기 저장(localStorage)으로 연다. 이름은 익명(하나·두리).
// 사용: require('./bpbuild.js').build(<출력 폴더>)
const {ROOM,buildScenes,at,c,q}=require('./lib');
const visits=[
  {id:'v1',p:'jamsil',d:'2027-04-03',h:'lg',v:'kia',hs:2,vs:4,m:'개막 시리즈! 첫 직관',n:0,at:1},
  {id:'v2',p:'suwon',d:'2027-05-16',h:'kt',v:'lg',hs:6,vs:1,m:'',n:0,at:2},
  {id:'v3',p:'gwangju',d:'2027-06-20',h:'kia',v:'lg',hs:5,vs:3,m:'첫 맞대결 직관. 같은 구장 다른 응원석, 7회 역전 홈런 때 하나만 소리 질렀음.',n:2,at:3},
  {id:'v4',p:'gwangju',d:'2027-08-08',h:'kia',v:'nc',hs:4,vs:4,m:'연장 12회까지 봤다. 막차 놓칠 뻔.',n:0,at:4},
  {id:'v5',p:'sajik',d:'2027-07-25',h:'lotte',v:'',hs:0,vs:0,m:'바다 보면서 응원',n:1,at:5},
  {id:'v6',p:'gocheok',d:'2026-12-13',h:'kiwoom',v:'',hs:0,vs:0,m:'',n:0,at:6}
];
const seedStamps=`[["2026-12-02","eat"],["2026-12-02","drink"],["2026-12-05","tteok"],["2026-12-06","drink"],["2026-12-06","taxi"],["2026-12-09","drink"]].map((a,i)=>({id:"t"+i,d:a[0],t:a[1],r:(i%5-2)*4,m:"",at:i}))`;
// 사진: 하늘·관중석·잔디·전광판을 그려 JPEG로
const photo=`(sky,score)=>{const c=document.createElement('canvas');c.width=800;c.height=600;const g=c.getContext('2d');
g.fillStyle=sky;g.fillRect(0,0,800,600);g.fillStyle='#e85a3c';g.beginPath();g.moveTo(0,250);g.lineTo(70,180);g.lineTo(730,180);g.lineTo(800,250);g.fill();
g.fillStyle='#2c6f43';g.fillRect(0,250,800,40);g.fillStyle='#3f9a5a';g.fillRect(0,290,800,310);
g.fillStyle='#d9a066';g.beginPath();g.moveTo(400,330);g.lineTo(560,450);g.lineTo(400,570);g.lineTo(240,450);g.fill();
g.fillStyle='#4fae69';g.beginPath();g.moveTo(400,355);g.lineTo(525,450);g.lineTo(400,545);g.lineTo(275,450);g.fill();
g.fillStyle='#2b2b2b';g.fillRect(60,40,240,110);g.fillStyle='#ffd166';g.font='60px sans-serif';g.textAlign='center';g.fillText(score,180,118);
return c.toDataURL('image/jpeg',.8)}`;
const ls=(o)=>`<script>try{localStorage.clear();const n=Date.now(),P=${photo};
localStorage.setItem('stamp-cal-v1',JSON.stringify(${seedStamps}));
localStorage.setItem('stamp-names',JSON.stringify({a:'하나',b:'두리'}));
localStorage.setItem('stamp-me-${ROOM}','a');
localStorage.setItem('stamp-cseen-${ROOM}',String(n));
localStorage.setItem('stamp-visits',${JSON.stringify(JSON.stringify(visits))});
${o.fans===false?'':`localStorage.setItem('stamp-fans',JSON.stringify({a:'kia',b:'lg'}));`}
localStorage.setItem('stamp-photo-v3',JSON.stringify([P('#9fd3ef','3 : 5'),P('#2b3a67','5 : 3')]));
localStorage.setItem('stamp-photo-v5',JSON.stringify([P('#bfe3f5','0 : 0')]));
}catch(e){document.title='SEED '+e.message}</script>`;
const ch=(sel,v)=>`{const e=document.querySelector('${sel}');e.value='${v}';e.dispatchEvent(new Event('change',{bubbles:true}))}`;
const scenes={
  main:[ls({}),''],
  map:[ls({}),at(300,c('bpbtn'))],
  list:[ls({}),at(300,c('bpbtn')+q('[data-btab="list"]'))],
  visit:[ls({}),at(300,c('bpbtn'))+at(450,q('[data-park="gwangju"]')+q('[data-vid="v3"]'))],
  visit2:[ls({}),at(300,c('bpbtn'))+at(450,q('[data-park="gwangju"]'))],
  rec:[ls({}),at(300,c('bpbtn'))+at(450,q('[data-park="daegu"]'))+at(600,ch('[data-g="v"]','lg'))+at(700,q('[data-step="h+"]')+q('[data-step="h+"]')+q('[data-step="h+"]')+q('[data-step="v+"]')+"document.getElementById('rmemo').value='9회말 끝내기 안타!';")],
  fans:[ls({}),at(300,c('bpbtn'))+at(450,c('bfans'))],
  nofans:[ls({fans:false}),at(300,c('bpbtn'))],
  calsheet:[ls({}),at(300,q('[data-d="2026-12-13"]'))],
  darkmap:[ls({}),at(300,c('bpbtn'))],
  darkvisit:[ls({}),at(300,c('bpbtn'))+at(450,q('[data-park="gwangju"]')+q('[data-vid="v3"]'))],
};
exports.build=out=>buildScenes(out,scenes);
