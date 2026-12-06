/** 성향 칸: -2 진보, -1 중도진보, 0 중도, 1 중도보수, 2 보수 */
export type Lean = -2 | -1 | 0 | 1 | 2;
export const LEANS: readonly Lean[] = [-2, -1, 0, 1, 2];

export interface Video {
  id: number;
  lean: Lean;
  /** 자극성(각성도) 0~1. 높을수록 분노·공포를 자극하는 제목과 썸네일 */
  hot: number;
  title: string;
  /** 가상 조회수(만 회) */
  views: number;
}

export interface FeedItem {
  video: Video;
  /** true면 개인화하지 않은 칸(인기·신규 영상)에서 나온 추천 */
  explore: boolean;
}

/** 성향 칸별 개수 또는 비율. 인덱스는 LEANS 순서 */
export type LeanVector = [number, number, number, number, number];

export interface ModelParams {
  /** 한 번 클릭할 때 그 성향 칸에 더하는 가중치 */
  learnRate: number;
  /** 클릭마다 프로필이 초기값 쪽으로 돌아가지 않고 남는 비율(1이면 잊지 않음) */
  retain: number;
  /** 중도 쪽 영상을 눌렀을 때 같은 방향의 더 극단 칸에 번지는 비율 */
  neighborPull: number;
  /** 자극성 선호를 점수에 반영하는 세기 */
  arousalWeight: number;
  /** 피드 6칸 중 개인화하지 않는 칸 수(인기·신규 영상) */
  exploreSlots: number;
}

export interface SimState {
  /** 알고리즘이 추정한 성향 관심도(정규화 전 가중치) */
  affinity: LeanVector;
  /** 알고리즘이 추정한 자극성 선호 0~2 */
  arousal: number;
  clicks: number;
  /** 최근에 본 영상 id. 다음 피드에서 뺀다 */
  recent: number[];
  feed: FeedItem[];
  /** 단계별 피드 구성 */
  history: LeanVector[];
  /** 결정적 난수 상태 */
  seed: number;
}
