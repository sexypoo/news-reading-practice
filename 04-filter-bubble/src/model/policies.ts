import { POOL } from "./pool";
import { click, dominantSide, initialState, oneSideCount } from "./recommender";
import { nextRandom } from "./rng";
import type { ModelParams, SimState, Video } from "./types";

/*
 * 가상의 "사용자"가 무엇을 누를지 정하는 규칙. 알고리즘(recommender.ts)과 따로 둔다.
 * 연구에서도 알고리즘 효과와 사용자 선택 효과를 나누는 것이 핵심 쟁점이다.
 */
export type Policy = (state: SimState) => [Video, number];

/**
 * 자동 클릭 데모의 가상 시청자: 한쪽 성향(side)이 있고 자극적인 영상에 끌린다.
 * 피드에 그쪽 영상이 있으면 그중 가장 자극적인 것을, 없으면 피드 전체에서 가장 자극적인 것을 누른다. 동점이면 무작위.
 */
export const partisanHotPicker = (side: -1 | 1): Policy => (state) => {
  const own = state.feed.filter(({ video }) => Math.sign(video.lean) === side);
  const pool = own.length ? own : state.feed;
  const max = Math.max(...pool.map(({ video }) => video.hot));
  const top = pool.filter(({ video }) => video.hot === max);
  const [r, s] = nextRandom(state.seed);
  return [top[Math.floor(r * top.length)].video, s];
};

/** 피드에서 아무거나 누른다 */
export const pickRandom: Policy = (state) => {
  const [r, s] = nextRandom(state.seed);
  return [state.feed[Math.floor(r * state.feed.length)].video, s];
};

/**
 * 반대쪽 영상 일부러 보기: 추정 프로필이 기운 반대쪽에서 차분한 영상(자극성 0.5 미만)을 직접 찾아 본다.
 * 피드에 없어도 검색으로 찾아본다고 가정하고 전체 풀에서 고른다. 아직 기운 쪽이 없으면 중도 영상.
 */
export const pickCrossCutting: Policy = (state) => {
  const dom = dominantSide(state.affinity);
  const want = (v: Video) => (dom === "L" ? v.lean > 0 : dom === "R" ? v.lean < 0 : v.lean === 0);
  const c = POOL.filter((v) => want(v) && v.hot < 0.5 && !state.recent.includes(v.id));
  const [r, s] = nextRandom(state.seed);
  return [c[Math.floor(r * c.length)], s];
};

export function step(state: SimState, policy: Policy, p: ModelParams): SimState {
  const [video, seed] = policy(state);
  return click({ ...state, seed }, video, p);
}

/**
 * 가상 사용자 n명을 같은 규칙으로 돌려 클릭 수별 "한쪽 성향 칸 수 / 6"의 평균을 낸다.
 * 가정을 바꾸면 결과가 얼마나 달라지는지 보여 주는 데 쓴다.
 */
export function averageOneSide(p: ModelParams, policyFor: (user: number) => Policy, clicks: number, n: number, seed = 1): number[] {
  const sum = new Array(clicks + 1).fill(0);
  for (let u = 0; u < n; u++) {
    const policy = policyFor(u);
    let st = initialState(seed * 100003 + u * 7919);
    sum[0] += oneSideCount(st.feed);
    for (let k = 1; k <= clicks; k++) {
      st = step(st, policy, p);
      sum[k] += oneSideCount(st.feed);
    }
  }
  return sum.map((x) => x / n / 6);
}
