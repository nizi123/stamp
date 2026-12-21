// 타입 검사(npm run check)에만 쓰는 선언. 배포되는 앱은 이 파일을 읽지 않는다.

/** index.html 머리에서 정한다 */
declare const APP_VER: string;
/** Firebase compat SDK (gstatic에서 불러옴) */
declare const firebase: any;
interface Window { FB_CONFIG?: Record<string, string>; firebase?: unknown }

/** 도장 종류 */
type Kind = 'eat' | 'drink' | 'tteok' | 'taxi';

/** 찍은 도장 하나: rooms/{방}/stamps/{id} */
interface Item {
  id: string;
  /** 날짜 YYYY-MM-DD */
  d: string;
  t: Kind;
  /** 메모 (300자까지) */
  m: string;
  /** 기울기 -20~20도 */
  r: number;
  /** 찍은 시각 (ms) */
  at: number;
}

/** 금연 상태: rooms/{방}/meta/quit */
interface Quit {
  /** 시작일 YYYY-MM-DD */
  from: string;
  /** 몇 번째 도전 */
  n: number;
  /** 휴식중이면 true */
  p: boolean;
  /** 휴식 시작일, 없으면 '' */
  ps: string;
}

/** 두 사람: a = 첫 번째 사람, b = 두 번째 사람 (이름은 rooms/{방}/meta/names) */
type Who = 'a' | 'b';

/** 쿠폰 한 장: rooms/{방}/coupons/{id}. 받는 사람은 준 사람(f)이 아닌 쪽 */
interface Coupon {
  id: string;
  /** 쿠폰 이름 (20자까지) */
  n: string;
  /** 쿠폰 내용 (200자까지) */
  b: string;
  /** 발급 이유 (200자까지) */
  w: string;
  /** 마지막 날 YYYY-MM-DD, 기한 없음이면 '' */
  u: string;
  /** 색 번호 (CC) */
  c: number;
  /** 준 사람 */
  f: Who;
  /** 준 시각 (ms) */
  at: number;
  /** 사용한 날 YYYY-MM-DD, 아직이면 '' */
  used: string;
}

/** 도장 저장소: Firestore 또는 이 기기 */
interface Store {
  add(i: Item): Promise<unknown>;
  update(id: string, p: Partial<Item>): Promise<unknown>;
  remove(id: string): Promise<unknown>;
}

/** 구단 */
type Team = 'lotte' | 'hanwha' | 'samsung' | 'kia' | 'nc' | 'lg' | 'doosan' | 'kiwoom' | 'ssg' | 'kt';
/** 1군 홈구장 */
type Park = 'jamsil' | 'gocheok' | 'incheon' | 'suwon' | 'daejeon' | 'daegu' | 'gwangju' | 'changwon' | 'sajik';

/** 야구장에 간 날 하나: rooms/{방}/visits/{id}. 사진은 rooms/{방}/photos/{id}-{0..2} */
interface Visit {
  id: string;
  p: Park;
  /** 간 날 YYYY-MM-DD */
  d: string;
  /** 홈팀 (잠실만 둘 중 하나를 고른다) */
  h: Team;
  /** 원정팀, 경기 기록을 안 쓰면 '' */
  v: Team | '';
  /** 홈팀 점수 */
  hs: number;
  /** 원정팀 점수 */
  vs: number;
  /** 한 줄 메모 (100자까지) */
  m: string;
  /** 사진 수 0~3 */
  n: number;
  /** 저장한 시각 (ms) */
  at: number;
}
