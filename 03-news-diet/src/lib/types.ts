/** 공통 데이터 형식 (../shared/DECISIONS.md의 shared/outlets.json 형식을 따른다). */
export type OutletType = "신문" | "방송" | "통신" | "인터넷";
/** 언론사 성향: 방향만. 진보 −1, 중도 0, 보수 +1. */
export type Lean = -1 | 0 | 1;
/** 스스로 생각하는 위치(5단계): 진보 −2 … 보수 +2. 식단 척도와 비교할 땐 ÷2 한다. */
export type SelfLean = -2 | -1 | 0 | 1 | 2;

export interface Outlet {
  id: string;
  name: string;
  type: OutletType;
  /** 근거가 없으면 null(분류 없음). */
  lean: Lean | null;
  /** sources의 id 하나(bigkinds-expert, bigkinds-lit, gallup-YYYYqN) 또는 null. */
  leanSource: string | null;
  /** 출처의 원래 수치·분류(화면 공개용). */
  leanDetail: string;
  status: "draft" | "confirmed";
}

export interface LeanSourceRef {
  id: string;
  citation: string;
  url?: string;
  /** 조사 시점 */
  period: string;
  appliesTo: string;
  /** 출처 값 → −1/0/+1 환산 방법 */
  conversion: string;
  list?: string;
  checked?: string;
}

/** shared/outlets.json 파일 전체 */
export interface OutletsFile {
  updatedAt: string;
  method: string;
  caveats: string[];
  sources: LeanSourceRef[];
  outlets: Outlet[];
}

/** 언론사가 아닌 정보 경로: 포털, 유튜브, 커뮤니티, SNS, 메신저. */
export interface Platform {
  id: string;
  name: string;
  kind: "포털" | "유튜브와 팟캐스트" | "커뮤니티와 SNS";
  /**
   * aggregator: 여러 언론사 기사를 모아 보여 줌(성향 계산에서 제외, 혼합으로 표시)
   * unrated: 출처는 알 수 있지만 성향 근거 자료가 부족함(분류 불가)
   * unclear: 원 출처를 확인하기 어려움(출처 불명)
   */
  origin: "aggregator" | "unrated" | "unclear";
  examples?: string;
  /** 사용자가 직접 성향을 느낌으로 매길 수 있는지(유튜브 채널 등). */
  selfRatable?: boolean;
}

/** 다양성 계산에 쓰는 매체 종류. */
export const GROUPS = ["신문과 통신", "방송", "인터넷 언론", "포털", "유튜브와 팟캐스트", "커뮤니티와 SNS"] as const;
export type Group = (typeof GROUPS)[number];

/** 계산에 들어가는 하나의 정보원. 언론사와 플랫폼을 같은 모양으로 맞춘 것. */
export interface DietSource {
  id: string;
  name: string;
  group: Group;
  lean: Lean | null;
  origin: "rated" | "unrated-outlet" | "aggregator" | "unrated" | "unclear";
  selfRatable?: boolean;
}

/** 0 안 봄, 1 가끔, 2 자주, 3 매일 */
export type Freq = 0 | 1 | 2 | 3;

export interface Answers {
  freq: Record<string, Freq>;
  /** 사용자가 직접 느낀 성향(분류 불가 출처에만). 근거 값과 섞지 않고 따로 계산한다. */
  selfRated: Record<string, Lean>;
  /** 스스로 생각하는 자기 위치(5단계). 응답 안 함이면 null. */
  selfPosition: SelfLean | null;
}

export const EMPTY_ANSWERS: Answers = { freq: {}, selfRated: {}, selfPosition: null };
