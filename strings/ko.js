// @ts-nocheck
// 꼭지켜요 화면에 나오는 모든 문구 (한국어).
// 문구 파일은 고치기 쉽게 타입 표시 없이 둔다. 키 이름은 이 파일을 쓰는 쪽(js/)에서 검사된다.
// 다른 언어를 더하려면 이 파일을 복사해 strings/en.js처럼 만들고 값만 번역한 뒤,
// index.html 맨 위의 LANG 목록에 그 언어를 넣으면 된다.
// 숫자나 이름이 들어가는 문구는 함수로 되어 있다: 어순이 다른 언어도 문장 전체를 바꿀 수 있다.
const S=(()=>{
// 애칭: 비워 두면('') 이름 없이 자연스러운 문구로 바뀐다.
const who='태환이';       // 금연하는 사람, 달력 주소를 받는 사람
const pet='태쥐';         // 다시 도전 응원 팝업에서 부르는 애칭
const sig='-쥐야무야-';   // 금연 포기 확인 팝업의 서명

// 받침에 따라 조사를 고른다: josa('떡볶이','은','는') → '는'
const josa=(w,a,b)=>(w.charCodeAt(w.length-1)-0xAC00)%28?a:b;
const to=who?`${who}에게 `:'';

return {
  lang:'ko',
  locale:'ko-KR',
  appName:'꼭지켜요',
  weekdays:['일','월','화','수','목','금','토'],

  items:{
    eat:{n:'배달·외식',ph:'뭐 먹었어? 어디서?'},
    drink:{n:'음주',ph:'누구랑, 얼마나?'},
    tteok:{n:'떡볶이',ph:'어느 집 떡볶이?'},
    taxi:{n:'택시',ph:'어디서 어디로?'}
  },

  // 맨 위
  yearAll:'1년 전체 보기',
  year:y=>`${y}년`,
  monthTitle:m=>`${m}월의 도장`,
  today:'오늘',
  todaySee:'오늘 날짜 보기',
  todayBack:'오늘로 돌아가기',
  prevMonth:'이전 달',
  nextMonth:'다음 달',

  // 남은 횟수 카드
  chipsLabel:'이번 달 남은 횟수',
  left:n=>`${n}번 남았어요`,
  monthDone:'이번 달은 끝!',
  over:n=>`${n}번 넘었어요`,
  chipAria:(name,c,lim)=>`${name} ${c}회 사용, 한도 ${lim}회. 도장 들기`,

  // 달력과 기록
  calLabel:'달력',
  dayAria:(d,names)=>`${d}일${names?', '+names:''}`,
  date:(m,d,wd)=>`${m}월 ${d}일 (${wd})`,
  dateShort:(d,wd)=>`${d}일 (${wd})`,
  count:n=>n?`${n}개`:'',
  logTitle:(m,n)=>`${m}월 기록 ${n?n+'개':''}`,
  noMemo:'메모 없음',
  logEmpty:'아직 찍은 도장이 없어요. 아래에서 도장을 집어 날짜를 눌러 보세요.',
  logLoading:'기록을 불러오는 중이에요…',
  share:`${to}달력 주소 보내기`,

  // 도장 상자
  trayLabel:'도장',
  loading:'불러오는 중이에요…',
  hintIdle:'도장을 집어 들고 날짜를 눌러 찍어요',
  holding:name=>`${name} 도장을 들었어요. 날짜를 꾹!`,
  drop:'내려놓기',
  usedUp:'끝',
  usedUpAria:', 이번 달 다 씀',
  fullMsg:(name,m,lim)=>`${name}${josa(name,'은','는')} ${m}월 ${lim}번을 다 썼어요`,
  stamped:(name,c,lim)=>`${name} ${c}/${lim} 쾅!${c>=lim?' 이번 달은 이게 마지막이에요':''}`,
  writeMemo:'메모 쓰기',

  // 날짜 시트
  stampedAt:t=>`${t} 찍음`,
  del:'지우기',
  memoAria:name=>`${name} 메모`,
  dayEmpty:'아직 도장이 없어요.',
  addTitle:'이 날에 도장 찍기',
  done:'완료',
  deleted:name=>`${name} 도장을 지웠어요`,
  undo:'되돌리기',

  // 금연 디데이
  quitTitle:who?`${who} 금연`:'금연',
  quitAria:`${who?who+' ':''}금연 디데이, 자세히 보기`,
  resting:'금연 휴식중',
  restSince:d=>d?`${d}부터 쉬는 중`:'쉬는 중',
  again:'다시 도전',
  giveUp:'금연 포기',
  since:(d,n)=>`${d}부터${n>1?` · ${n}번째 도전`:''}`,
  soon:'곧 시작',
  dayN:n=>`${n}일째`,
  milestone:n=>n%365===0?`${n/365}년`:`${n}일`,
  reached:m=>`${m} 달성!`,
  until:m=>`${m}까지`,
  daysLeft:n=>`${n}일 남음`,
  restMeta:(d,n)=>`${d?d+'부터 쉬는 중 · ':''}지금까지 ${n}번 도전`,
  quitMeta:(d,n)=>`${d}부터 · ${n}번째 도전`,
  close:'닫기',
  cfTitle:'정말정말정말 포기하꺼야?',
  cfSig:sig,
  cfNo:'아니, 계속할래',
  cfOk:'OK',
  rested:'금연 휴식중으로 바뀌었어요. 다시 도전은 언제든!',
  cheerTop:'허얼 정말??',
  cheerLine:pet?`${pet}${josa(pet,'을','를')} 응원해요`:'응원해요',
  hearts:'하트 두 개',
  restartSub:(d,n)=>`${d}부터 다시 1일째 · ${n}번째 도전`,
  fighting:'화이팅!',

  // 1년 보기
  prevYear:'이전 해',
  nextYear:'다음 해',
  times:n=>`${n}회`,
  month:m=>`${m}월`,
  monthAria:(y,m,n)=>`${y}년 ${m}월 열기, 도장 ${n}개`,

  // 저장과 연결
  saveFail:'저장하지 못했어요',
  saveFailEdit:'저장하지 못했어요. 편집 권한을 확인해 주세요.',
  saveFailNet:'저장하지 못했어요. 인터넷 연결을 확인해 주세요.',
  memoFail:'메모를 저장하지 못했어요',
  delFail:'지우지 못했어요',
  slow:'기록을 불러오는 데 시간이 걸리고 있어요…',
  loadFail:'기록을 불러오지 못했어요. 인터넷 연결이나 주소를 확인해 주세요.',
  offline:'저장 서버가 아직 연결되지 않아 이 기기에만 저장돼요.',

  // 주소 보내기
  shareText:'우리 약속 달력, 꼭지켜요',
  copied:`주소를 복사했어요. ${to}보내 주세요!`,
  copyFail:'복사가 안 돼요. 주소창의 주소를 그대로 보내 주세요.',

  // 처음 화면
  setupIntro:'이미 쓰던 달력이 있다면, 그 달력 주소를 붙여 넣어 주세요.',
  codePh:'달력 주소 붙여넣기',
  codeAria:'달력 주소',
  join:'내 달력 열기',
  or:'처음 쓰는 거라면',
  make:'새 달력 만들기',
  setupNote:`만든 뒤 주소를 ${to}보내면 같이 찍을 수 있어요.`,
  badCode:'주소에서 달력 코드를 찾지 못했어요. 받은 주소 전체를 붙여 넣어 주세요.',
  joined:'내 달력을 열었어요!',
  made:'달력을 만들었어요!',
  sendAddr:'주소 보내기'
};
})();
