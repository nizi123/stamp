// 홈 정돈 동작 테스트: 도장 막대 점, 오늘 버튼, 달력 도장 두 개까지, 바로가기 카드 (bpbuild 장면 폴더에 만든다).
const {wrap}=require('./lib');
exports.make=dir=>[wrap(dir,'main.html','tray.html',[],`
const fc=k=>QA('#tools [data-k="'+k+'"] .pips i.f').length,ym=Q('#grid .day[data-d]').dataset.d.slice(0,7);
ok('today hidden on this month',$$('tdy').hidden);
ok('no chips card',!$$('chips'));
ok('bp card',$$('bpbt').textContent==='야구장5/9');
ok('quit bar',getComputedStyle(Q('.dbar')).display==='block');
ok('wood stamps',QA('#tools .tool > svg').length===4&&QA('#tools .pad').length===4);
const e0=fc('eat'),d0=fc('drink');
ok('pips eat 1/5',e0===1&&QA('#tools [data-k="eat"] .pips i').length===5);
ok('pips drink 3/8',d0===3&&QA('#tools [data-k="drink"] .pips i').length===8);
ok('tteok full',Q('#tools [data-k="tteok"]').classList.contains('full')&&Q('#tools [data-k="tteok"]').disabled);
ok('aria count',Q('#tools [data-k="eat"]').getAttribute('aria-label').includes('5번 중 1번'));
Q('#tools [data-k="eat"]').click();await w(20);
Q('#grid [data-d="'+ym+'-02"]').click();await w(1500);
ok('pip filled after stamp',fc('eat')===2);
ok('two stamps max',QA('#grid [data-d="'+ym+'-02"] .inks .imp').length===2&&Q('#grid [data-d="'+ym+'-02"] .more')?.textContent==='+1');
$$('prev').click();await w(20);
ok('today shown on other month',!$$('tdy').hidden);
$$('tdy').click();await w(20);
ok('today hidden again',$$('tdy').hidden);
`)];
