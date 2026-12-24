// npm test: 장면을 만들고 테스트 페이지를 헤드리스 Edge 로 차례로 돌린다. 하나라도 "ALL n OK" 가 아니면 exit code 1.
const fs = require('fs');
const { tmp, fileUrl, run } = require('./lib');

(async () => {
  const bp = tmp('bp'), cp = tmp('cp');
  require('./bpbuild').build(bp);
  require('./cpbuild').build(cp);
  const suites = [['야구장', bp, './bpflow'], ['쿠폰', cp, './cpflow'], ['자동 지정', cp, './cpauto'], ['홈', bp, './trayflow'], ['실패 알림', bp, './failflow']];
  let bad = 0;
  for (const [name, dir, mod] of suites) for (const page of require(mod).make(dir)) {
    const [title, detail] = await run(fileUrl(dir, page));
    const ok = /^ALL \d+ OK$/.test(title);
    console.log(`${ok ? 'ok  ' : 'FAIL'} ${name} ${page}: ${title || '(시간 안에 끝나지 않음)'}`);
    if (!ok) { bad++; if (detail) console.log('     ' + detail); }
  }
  if (bad) { console.log(`${bad}개 실패. 장면 폴더: ${bp} ${cp}`); process.exit(1); }
  for (const d of [bp, cp]) fs.rmSync(d, { recursive: true, force: true });
})().catch(e => { console.error(e); process.exit(1); });
