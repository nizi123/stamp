// 읽기·쓰기 실패 알림 테스트: 가짜 Firestore 가 error 콜백을 부르거나 저장을 거부할 때 안내 띠·알림이 뜨는지 (bpbuild 장면 폴더에 만든다).
// 장면은 Firebase 없이 localStorage 로 돌아서 실패 경로를 타지 않으므로, 앱 함수에 가짜 컬렉션을 직접 넘긴다.
const {wrap}=require('./lib');
exports.make=dir=>[wrap(dir,'main.html','fail.html',[],`
  const bn=()=>$$('banner').classList.contains('on')?$$('banner').textContent:'',msg=()=>$$('toast').classList.contains('on')?$$('tmsg').textContent:'';
  const no=()=>Promise.reject(new Error('permission-denied'));
  let subs=0;
  const failDoc={onSnapshot:(a,err)=>{subs++;setTimeout(()=>err(new Error('permission-denied')),0)},set:no,update:no,delete:no,get:no};
  const failCol={onSnapshot:failDoc.onSnapshot,doc:()=>failDoc};
  const failRd={collection:()=>failCol};
    banner('');ok('banner starts empty',bn()==='');
    couponBoot(failRd);await w(30);
    ok('coupon+names read fail -> banner',subs===2&&bn()===S.loadFailPart);
    banner('');partFailed=false;subs=0;
    ballBoot(failRd);await w(30);
    ok('visits+fans read fail -> banner',subs===2&&bn()===S.loadFailPart);
    // 도장을 뒤늦게 다 불러와도 안내 띠는 남는다
    ready=false;dbStore({onSnapshot:(okcb)=>setTimeout(()=>okcb({docs:[]}),0),doc:()=>failDoc});await w(30);
    ok('banner stays after stamps load',ready===true&&bn()===S.loadFailPart);
    partFailed=false;ready=false;dbStore({onSnapshot:(okcb)=>setTimeout(()=>okcb({docs:[]}),0),doc:()=>failDoc});await w(30);
    ok('no failure -> banner cleared',bn()==='');
    ready=false;dbStore(failCol);await w(30);
    ok('stamps read fail -> banner (as before)',bn()===S.loadFail);
    ready=true;
    // 사진 읽기 실패: 알림 한 번, 다시 부르지 않는다
    let gets=0;photoCol={doc:()=>({get:()=>{gets++;return no()},delete:no,set:no})};
    visits=[{id:'f1',p:'gwangju',d:'2027-06-20',h:'kia',v:'lg',hs:5,vs:3,m:'',n:2,at:3}];render();
    openBv();openVisit('gwangju','f1');await w(80);
    ok('photo read fail -> toast',msg()===S.bpPhotoLoadFail);
    ok('photo read not retried in a loop',gets===2);
    ok('photo box says failed',document.querySelector('#vbody .vload').textContent===S.bpPhotoLoadFail);
    openVisit('gwangju','f1');await w(80);
    ok('reopen retries once',gets===4);
    // 쓰기 실패
    $$('toast').classList.remove('on');dropPhotos('f1');await w(30);
    ok('photo delete fail -> toast',msg()===S.delFail);
    closeVisit();closeBv();
    me='a';names={a:'하나',b:'두리',t:'ab'};
    coupons=[{id:'k1',n:'쿠폰',b:'',w:'',u:'',c:0,f:'a',at:1,used:''}];render();
    openC='k1';deleteCoupon();await w(30);
    ok('coupon delete fail -> toast',msg()===S.delFail);
    $$('toast').classList.remove('on');
    coupons=[{id:'k1',n:'쿠폰',b:'',w:'',u:'',c:0,f:'a',at:1,used:''}];openC='k1';couponCol={doc:()=>({delete:()=>Promise.resolve(),set:no})};
    deleteCoupon();await w(30);$$('tbtn').click();await w(30);
    ok('coupon undo save fail -> toast',msg()===S.saveFailNet);
    // 도장 지우기 되돌리기 실패
    store={add:no,update:no,remove:()=>Promise.resolve()};
    const d=TODAY;items=[{id:'i1',d,t:'eat',m:'',r:0,at:1}];render();openDay(d);await w(30);
    document.querySelector('#sheet [data-del]').click();await w(30);$$('tbtn').click();await w(30);
    ok('stamp undo save fail -> toast',msg()===S.saveFail);
`)];
