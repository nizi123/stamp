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

/** 도장 저장소: Firestore 또는 이 기기 */
interface Store {
  add(i: Item): Promise<unknown>;
  update(id: string, p: Partial<Item>): Promise<unknown>;
  remove(id: string): Promise<unknown>;
}
