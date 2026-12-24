// 자동으로 휴대폰 주인 정하기 테스트 페이지 4개 (cpbuild 장면 폴더에 만든다).
const {ROOM,wrap}=require('./lib');
const names=`JSON.stringify({a:'하나',b:'두리'})`;
exports.make=dir=>[
// 1) 상대가 이미 정한 방: 이 휴대폰은 묻지 않고 남은 사람으로
  wrap(dir,'who.html','auto.html',[[names,`JSON.stringify({a:'하나',b:'두리',t:'a'})`]],`
ok('auto me = b',localStorage.getItem('stamp-me-${ROOM}')==='b');
ok('taken now ab',N().t==='ab');
$$('cbox').click();await w(50);
ok('no who sheet',!$$('wsheet').classList.contains('on'));
ok('auto toast',$$('tmsg').textContent.includes('두리의 휴대폰')&&$$('tbtn').textContent==='바꾸기');
ok('box shows other',$$('cgivet').textContent==='하나에게 쿠폰 주기');
$$('tbtn').click();await w(50);
ok('change opens who',$$('wsheet').classList.contains('on')&&$$('wmeb').getAttribute('aria-pressed')==='true');
$$('wmea').click();$$('wsave').click();await w(20);
ok('changed to a',localStorage.getItem('stamp-me-${ROOM}')==='a'&&N().t==='ab');
$$('cvclose').click();$$('cbox').click();await w(50);
ok('toast once',!$$('tmsg').textContent.includes('저절로')&&!$$('toast').classList.contains('on')||!$$('tmsg').textContent.includes('두리의 휴대폰으로 정했어요'));`),
// 2) 이미 주인이 정해진 휴대폰 (업데이트 전에 고른 경우): 달력에 기록을 채운다
  wrap(dir,'box.html','backfill.html',[],`
ok('backfilled taken a',N().t==='a');`),
// 3) 아무도 안 정한 방: 물어보고, 고르면 기록
  wrap(dir,'who.html','first.html',[],`
ok('not auto',localStorage.getItem('stamp-me-${ROOM}')===null);
$$('cbox').click();await w(50);
ok('who opens',$$('wsheet').classList.contains('on'));
$$('wmea').click();$$('wsave').click();await w(20);
ok('taken a',N().t==='a'&&localStorage.getItem('stamp-me-${ROOM}')==='a');`),
// 4) 둘 다 정해진 방에서 새 기기: 물어본다
  wrap(dir,'who.html','third.html',[[names,`JSON.stringify({a:'하나',b:'두리',t:'ab'})`]],`
ok('third not auto',localStorage.getItem('stamp-me-${ROOM}')===null);
$$('cbox').click();await w(50);
ok('third asks',$$('wsheet').classList.contains('on'));`),
];
