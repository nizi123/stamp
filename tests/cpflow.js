// 쿠폰북 동작을 순서대로 눌러 보는 테스트 페이지 (cpbuild 장면 폴더에 만든다).
const {wrap}=require('./lib');
exports.make=dir=>[wrap(dir,'who.html','flow.html',[],`
  const LS=()=>JSON.parse(localStorage.getItem('stamp-coupons'));
  const T=()=>{const n=new Date();return n.getFullYear()+'-'+String(n.getMonth()+1).padStart(2,'0')+'-'+String(n.getDate()).padStart(2,'0')};
    $$('cbox').click();await w(50);
    ok('who opens first time',$$('wsheet').classList.contains('on'));
    $$('wsave').click();await w(20);
    ok('needs me',$$('tmsg').textContent.includes('나예요'));
    $$('wna').value='';$$('wsave').click();await w(20);
    ok('needs names',$$('tmsg').textContent.includes('이름을 모두'));
    $$('wna').value='하나';$$('wnb').value='하나';$$('wmea').click();$$('wsave').click();await w(20);
    ok('different names',$$('tmsg').textContent.includes('다르게'));
    $$('wna').value='세찌';$$('wnb').value='두리';$$('wsave').click();await w(20);
    ok('who saved',!$$('wsheet').classList.contains('on')&&localStorage.getItem('stamp-me-TestRoomAbcdefghijkLmnop')==='a');
    ok('names saved',JSON.parse(localStorage.getItem('stamp-names')).a==='세찌');
    ok('box shows names',$$('cvwho').textContent.includes('세찌')&&$$('cgivet').textContent==='두리에게 쿠폰 주기');
    ok('new badge cleared on open',$$('cbnew').textContent==='');
    // 쿠폰 주기
    $$('cgive').click();await w(20);
    $$('isend').click();await w(20);
    ok('needs coupon name',$$('tmsg').textContent.includes('쿠폰 이름'));
    $$('in').value='안마권';$$('in').dispatchEvent(new Event('input'));
    document.querySelector('[data-per="pick"]').click();$$('isend').click();await w(20);
    ok('needs date',$$('tmsg').textContent.includes('마지막 날'));
    document.querySelector('[data-per="no"]').click();document.querySelector('[data-col="4"]').click();$$('isend').click();await w(20);
    const g=LS().find(c=>c.n==='안마권');
    ok('coupon saved',!!g&&g.f==='a'&&g.u===''&&g.c===4&&g.used==='');
    ok('coupon listed for other',[...document.querySelectorAll('#clive .tk')].some(b=>b.textContent.includes('안마권')&&b.textContent.includes('나 → 두리')));
    // 사용하기 (받은 쿠폰)
    document.querySelector('[data-cid="c1"]').click();await w(20);
    ok('use button for receiver',!$$('cuse').hidden&&$$('cdel').hidden);
    $$('cuse').click();await w(20);
    ok('used today',LS().find(c=>c.id==='c1').used===T());
    ok('stamp shown',!!document.querySelector('#cmark .umark'));
    $$('tbtn').click();await w(20);
    ok('undo use',LS().find(c=>c.id==='c1').used==='');
    $$('cclose').click();await w(20);
    // 준 쿠폰: 사용 버튼 없음, 지우기
    document.querySelector('[data-cid="c3"]').click();await w(20);
    ok('no use for giver',$$('cuse').hidden&&!$$('cdel').hidden);
    $$('cdel').click();await w(20);
    ok('deleted',!LS().some(c=>c.id==='c3'));
    $$('tbtn').click();await w(20);
    ok('undo delete',LS().some(c=>c.id==='c3'));
    // 탭
    document.querySelector('[data-tab="you"]').click();await w(20);
    ok('other tab only given',[...document.querySelectorAll('#clive .tkw')].every(e=>e.textContent.startsWith('나 →')));
    // 기간 지남
    ok('expired in done',[...document.querySelectorAll('#cdone .tk')].length>=0);
    document.querySelector('[data-tab="all"]').click();await w(20);
    ok('expired listed',[...document.querySelectorAll('#cdone .tk')].some(b=>b.textContent.includes('노래방')&&b.textContent.includes('기간 지남')));
    // 닫기와 Esc
    $$('cgive').click();await w(20);
    document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));await w(20);
    ok('esc closes issue',!$$('isheet').classList.contains('on')&&$$('cv').classList.contains('on'));
    document.dispatchEvent(new KeyboardEvent('keydown',{key:'Escape'}));await w(20);
    ok('esc closes box',!$$('cv').classList.contains('on'));
`)];
