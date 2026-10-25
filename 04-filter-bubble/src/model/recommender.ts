import { POOL } from "./pool";
import { nextRandom, randoms } from "./rng";
import type { FeedItem, Lean, LeanVector, ModelParams, SimState, Video } from "./types";
import { LEANS } from "./types";

/*
 * 추천 모델. 화면과 테스트가 같은 함수를 쓰도록 전부 순수 함수로 둔다(입력 상태를 바꾸지 않고 새 상태를 돌려줌).
 * 가정별 근거는 ./assumptions.ts에 있다.
 */

export const FEED_SIZE = 6;
const RECENT_LIMIT = 3;
/** 이보다 덜 자극적인 영상을 누르면 자극성 선호가 내려간다 */
const AROUSAL_BASELINE = 0.35;
const AROUSAL_STEP = 0.5;
const AROUSAL_MAX = 2;

export const idx = (lean: Lean) => lean + 2;
const zero = (): LeanVector => [0, 0, 0, 0, 0];
const prior = (): LeanVector => [1, 1, 1, 1, 1];

export function normalize(v: LeanVector): LeanVector {
  const t = v.reduce((a, b) => a + b, 0) || 1;
  return v.map((x) => x / t) as LeanVector;
}

export function composition(feed: FeedItem[]): LeanVector {
  const c = zero();
  feed.forEach(({ video }) => c[idx(video.lean)]++);
  return c;
}

/** 첫 화면: 성향마다 한 편씩, 나머지 한 칸은 무작위. 알고리즘이 아직 아무것도 모르는 상태 */
export function startFeed(seed: number): [FeedItem[], number] {
  let s = seed;
  const picked: Video[] = [];
  for (const lean of LEANS) {
    const c = POOL.filter((v) => v.lean === lean);
    const [r, ns] = nextRandom(s);
    s = ns;
    picked.push(c[Math.floor(r * c.length)]);
  }
  const rest = POOL.filter((v) => !picked.includes(v));
  const [r, ns] = nextRandom(s);
  picked.push(rest[Math.floor(r * rest.length)]);
  const [order, s2] = shuffle(picked, ns);
  return [order.map((video) => ({ video, explore: false })), s2];
}

export function initialState(seed: number): SimState {
  const [feed, s] = startFeed(seed);
  return { affinity: prior(), arousal: 0, clicks: 0, recent: [], feed, history: [composition(feed)], seed: s };
}

/** 클릭 한 번을 프로필에 반영한다(피드는 그대로) */
export function updateProfile(state: SimState, video: Video, p: ModelParams): Pick<SimState, "affinity" | "arousal"> {
  // 잊기: 이전 관심도가 초기값 쪽으로 조금씩 돌아간다
  const affinity = state.affinity.map((a) => 1 + (a - 1) * p.retain) as LeanVector;
  affinity[idx(video.lean)] += p.learnRate;
  // 중도 쪽 성향을 누르면 같은 방향의 더 극단 칸에도 관심이 번진다
  if (Math.abs(video.lean) === 1) affinity[idx(video.lean) + Math.sign(video.lean)] += p.learnRate * p.neighborPull;
  const arousal = clamp(state.arousal * p.retain + (video.hot - AROUSAL_BASELINE) * AROUSAL_STEP, 0, AROUSAL_MAX);
  return { affinity, arousal };
}

/**
 * 점수: (추정 성향 비율 ÷ 그 성향 후보 수) × (자극성 보너스).
 * 후보 수로 나눠야 개인화 칸의 성향 구성이 추정 비율을 따라간다. 무작위성은 nextFeed의 가중 추출에서 준다.
 */
export function score(video: Video, share: LeanVector, available: LeanVector, arousal: number, p: ModelParams): number {
  const i = idx(video.lean);
  return (share[i] / Math.max(1, available[i])) * (1 + p.arousalWeight * arousal * video.hot);
}

/** 다음 피드: 개인화 칸은 점수에 비례해 뽑고(가중 무복원 추출), 탐색 칸은 성향과 상관없이 무작위로 뽑는다 */
export function nextFeed(state: Pick<SimState, "affinity" | "arousal" | "recent" | "seed">, p: ModelParams): [FeedItem[], number] {
  const share = normalize(state.affinity);
  const candidates = POOL.filter((v) => !state.recent.includes(v.id));
  const available = zero();
  candidates.forEach((v) => available[idx(v.lean)]++);
  const explore = Math.max(0, Math.min(FEED_SIZE, Math.round(p.exploreSlots)));
  let [rs, s] = randoms(state.seed, candidates.length);
  // Efraimidis–Spirakis: key = r^(1/w)가 큰 순서로 고르면 가중치에 비례한 무복원 추출이 된다
  const personal = candidates
    .map((v, i) => ({ v, key: Math.pow(rs[i], 1 / Math.max(1e-9, score(v, share, available, state.arousal, p))) }))
    .sort((a, b) => b.key - a.key)
    .slice(0, FEED_SIZE - explore)
    .map(({ v }) => ({ video: v, explore: false }));
  const rest = candidates.filter((v) => !personal.some((x) => x.video === v));
  [rs, s] = randoms(s, rest.length);
  const exploring = rest
    .map((v, i) => ({ v, r: rs[i] }))
    .sort((a, b) => b.r - a.r)
    .slice(0, explore)
    .map(({ v }) => ({ video: v, explore: true }));
  return shuffle([...personal, ...exploring], s);
}

export function click(state: SimState, video: Video, p: ModelParams): SimState {
  const profile = updateProfile(state, video, p);
  const recent = [...state.recent, video.id].slice(-RECENT_LIMIT);
  const [feed, seed] = nextFeed({ ...profile, recent, seed: state.seed }, p);
  return { ...profile, recent, feed, seed, clicks: state.clicks + 1, history: [...state.history, composition(feed)] };
}

/* ---------- 지표 ---------- */

export interface Sides { L: number; C: number; R: number }

export function sides(v: LeanVector): Sides {
  return { L: v[0] + v[1], C: v[2], R: v[3] + v[4] };
}

/** 추정 프로필에서 기운 쪽. 차이가 10%p 미만이면 null */
export function dominantSide(affinity: LeanVector): "L" | "R" | null {
  const s = sides(normalize(affinity));
  if (Math.abs(s.L - s.R) < 0.1) return null;
  return s.L > s.R ? "L" : "R";
}

/** 피드 6칸 중 한쪽 성향(진보 또는 보수)이 차지한 최대 칸 수 */
export function oneSideCount(feed: FeedItem[]): number {
  const s = sides(composition(feed));
  return Math.max(s.L, s.R);
}

/** 피드 성향 다양성: 다섯 칸 분포의 정규화 섀넌 엔트로피(0 = 한 칸에 몰림, 1 = 고르게) */
export function diversity(feed: FeedItem[]): number {
  const share = normalize(composition(feed));
  const h = share.reduce((a, p) => (p > 0 ? a - p * Math.log(p) : a), 0);
  return h / Math.log(LEANS.length);
}

export function averageHot(feed: FeedItem[]): number {
  return feed.reduce((a, { video }) => a + video.hot, 0) / (feed.length || 1);
}

/* ---------- 도우미 ---------- */

function clamp(x: number, lo: number, hi: number) {
  return Math.min(hi, Math.max(lo, x));
}

function shuffle<T>(xs: T[], seed: number): [T[], number] {
  const [rs, s] = randoms(seed, xs.length);
  const out = xs.map((x, i) => ({ x, r: rs[i] })).sort((a, b) => a.r - b.r).map(({ x }) => x);
  return [out, s];
}
