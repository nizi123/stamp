// Firestore 규칙을 실제 데이터 없이 Rules API 테스트로 검사한다. 사용: npm run test:rules
// 준비: `firebase login` (Firebase CLI 토큰을 빌려 쓴다. 만료됐으면 `firebase projects:list` 를 한 번 실행)
const fs=require('fs'),os=require('os'),path=require('path');
const root=path.join(__dirname,'..');
const project=JSON.parse(fs.readFileSync(path.join(root,'.firebaserc'),'utf8')).projects.default;
const token=JSON.parse(fs.readFileSync(path.join(os.homedir(),'.config','configstore','firebase-tools.json'),'utf8')).tokens.access_token;
const content=fs.readFileSync(path.join(root,'firestore.rules'),'utf8').replace(/\r\n/g,'\n');
const R='abcdefghijklmnopqrstuvwx';
const P=`projects/${project}`,db=`/databases/(default)/documents`;
const ok={n:'설거지 면제권',b:'내용',w:'이유',u:'2027-01-31',c:2,f:'a',at:1,used:''};
const cases=[
  ['coupon create ok','create',`/rooms/${R}/coupons/x`,ok,'ALLOW'],
  ['coupon used ok','update',`/rooms/${R}/coupons/x`,{...ok,used:'2026-12-14'},'ALLOW'],
  ['coupon no end ok','create',`/rooms/${R}/coupons/x`,{...ok,u:''},'ALLOW'],
  ['coupon read','get',`/rooms/${R}/coupons/x`,null,'ALLOW'],
  ['coupon delete','delete',`/rooms/${R}/coupons/x`,null,'ALLOW'],
  ['coupon short room','create',`/rooms/short/coupons/x`,ok,'DENY'],
  ['coupon empty name','create',`/rooms/${R}/coupons/x`,{...ok,n:''},'DENY'],
  ['coupon long name','create',`/rooms/${R}/coupons/x`,{...ok,n:'x'.repeat(21)},'DENY'],
  ['coupon bad who','create',`/rooms/${R}/coupons/x`,{...ok,f:'c'},'DENY'],
  ['coupon bad color','create',`/rooms/${R}/coupons/x`,{...ok,c:5},'DENY'],
  ['coupon extra key','create',`/rooms/${R}/coupons/x`,{...ok,z:1},'DENY'],
  ['names ok','create',`/rooms/${R}/meta/names`,{a:'하나',b:'두리',at:1},'ALLOW'],
  ['names taken a','update',`/rooms/${R}/meta/names`,{a:'하나',b:'두리',t:'a',at:1},'ALLOW'],
  ['names taken ab','update',`/rooms/${R}/meta/names`,{a:'하나',b:'두리',t:'ab',at:1},'ALLOW'],
  ['names taken bad','update',`/rooms/${R}/meta/names`,{a:'하나',b:'두리',t:'c',at:1},'DENY'],
  ['names empty','create',`/rooms/${R}/meta/names`,{a:'',b:'두리',at:1},'DENY'],
  ['names long','create',`/rooms/${R}/meta/names`,{a:'x'.repeat(11),b:'두리',at:1},'DENY'],
  ['quit still ok','update',`/rooms/${R}/meta/quit`,{from:'2026-11-25',n:1,at:1,p:false,ps:''},'ALLOW'],
  ['quit with names keys','update',`/rooms/${R}/meta/quit`,{a:'하나',b:'두리',at:1},'DENY'],
  ['other meta doc','create',`/rooms/${R}/meta/other`,{a:'하나',b:'두리',at:1},'DENY'],
  ['stamp still ok','create',`/rooms/${R}/stamps/x`,{d:'2026-12-14',t:'eat',m:'',r:0,at:1},'ALLOW'],
  ['visit ok','create',`/rooms/${R}/visits/x`,{p:'sajik',d:'2027-07-25',h:'lotte',v:'hanwha',hs:3,vs:2,m:'끝내기!',n:2,at:1},'ALLOW'],
  ['visit no game','create',`/rooms/${R}/visits/x`,{p:'jamsil',d:'2027-04-03',h:'doosan',v:'',hs:0,vs:0,m:'',n:0,at:1},'ALLOW'],
  ['visit bad park','create',`/rooms/${R}/visits/x`,{p:'ulsan',d:'2027-07-25',h:'lotte',v:'',hs:0,vs:0,m:'',n:0,at:1},'DENY'],
  ['visit bad team','create',`/rooms/${R}/visits/x`,{p:'sajik',d:'2027-07-25',h:'lotte',v:'giants',hs:0,vs:0,m:'',n:0,at:1},'DENY'],
  ['visit 4 photos','create',`/rooms/${R}/visits/x`,{p:'sajik',d:'2027-07-25',h:'lotte',v:'',hs:0,vs:0,m:'',n:4,at:1},'DENY'],
  ['visit long memo','create',`/rooms/${R}/visits/x`,{p:'sajik',d:'2027-07-25',h:'lotte',v:'',hs:0,vs:0,m:'x'.repeat(101),n:0,at:1},'DENY'],
  ['visit extra key','create',`/rooms/${R}/visits/x`,{p:'sajik',d:'2027-07-25',h:'lotte',v:'',hs:0,vs:0,m:'',n:0,at:1,z:1},'DENY'],
  ['visit short room','create','/rooms/short/visits/x',{p:'sajik',d:'2027-07-25',h:'lotte',v:'',hs:0,vs:0,m:'',n:0,at:1},'DENY'],
  ['photo ok','create',`/rooms/${R}/photos/x-0`,{v:'x',i:0,s:'data:image/jpeg;base64,AAAA',at:1},'ALLOW'],
  ['photo bad index','create',`/rooms/${R}/photos/x-3`,{v:'x',i:3,s:'data:image/jpeg;base64,AAAA',at:1},'DENY'],
  ['photo too big','create',`/rooms/${R}/photos/x-0`,{v:'x',i:0,s:'x'.repeat(800001),at:1},'DENY'],
  ['fans ok','create',`/rooms/${R}/meta/fans`,{a:'lotte',b:'hanwha',at:1},'ALLOW'],
  ['fans none','update',`/rooms/${R}/meta/fans`,{a:'',b:'hanwha',at:1},'ALLOW'],
  ['fans bad','update',`/rooms/${R}/meta/fans`,{a:'giants',b:'hanwha',at:1},'DENY'],
  ['fans extra','update',`/rooms/${R}/meta/fans`,{a:'lotte',b:'hanwha',at:1,t:'a'},'DENY'],
];
const testCases=cases.map(([name,method,p,data,exp])=>{
  const req={method,path:db+p};
  if(data)req.resource={data};
  return {expectation:exp,request:req,...(method==='update'?{resource:{data}}:{})};
});
(async()=>{
  const r=await fetch(`https://firebaserules.googleapis.com/v1/${P}:test`,{method:'POST',headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','X-Goog-User-Project':project},
    body:JSON.stringify({source:{files:[{name:'firestore.rules',content}]},testSuite:{testCases}})});
  const j=await r.json();
  if(j.error){console.log('ERR',JSON.stringify(j.error));process.exit(1)}
  let bad=0;
  (j.testResults||[]).forEach((t,i)=>{const pass=t.state==='SUCCESS';if(!pass)bad++;console.log((pass?'ok  ':'FAIL')+' '+cases[i][0]+(pass?'':' '+JSON.stringify(t.debugMessages||t.errorPosition||'')))});
  console.log(bad?bad+' failed':'all passed');
  if(bad)process.exit(1);
})();
