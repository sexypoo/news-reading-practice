import { GROUPS, type Answers, type DietSource, type Group, type SelfLean } from "./types";

/**
 * 빈도 → 가중치. 대략 "일주일에 며칠 보는가"로 정했다.
 * 안 봄 0일, 가끔 1일, 자주 3일, 매일 7일.
 */
export const FREQ_WEIGHT = [0, 1, 3, 7] as const;
export const FREQ_LABEL = ["안 봄", "가끔", "자주", "매일"] as const;
export const FREQ_HINT = ["", "주 1일 이하", "주 2~5일", "거의 매일"] as const;

export type Side = "L" | "C" | "R";
export const SIDES: Side[] = ["L", "C", "R"];
export const SIDE_NAME: Record<Side, string> = { L: "진보", C: "중도", R: "보수" };
/** 스스로 생각하는 위치 5단계 이름. 식단 위치(−1~+1)를 부를 때도 2배 해서 이 이름을 쓴다. */
export const SELF_NAME: Record<SelfLean, string> = { [-2]: "진보", [-1]: "중도진보", 0: "중도", 1: "중도보수", 2: "보수" };
/** 5단계 자기 위치를 식단 척도(−1~+1)로: ÷2. 진보 −1, 중도진보 −0.5, … */
export const selfToScale = (s: SelfLean) => s / 2;

export const sideOf = (lean: number): Side => (lean < 0 ? "L" : lean > 0 ? "R" : "C");

/** 섀넌 엔트로피 H = -Σ p·ln p (p = 가중치/합). 0·ln0은 0으로 본다. */
function shannon(weights: number[], total: number): number {
  const h = weights.reduce((acc, w) => (w > 0 ? acc - (w / total) * Math.log(w / total) : acc), 0);
  return h + 0; // -0 방지
}

/**
 * 정규화 섀넌 엔트로피: H / ln(k). 0(한 범주에 몰림) ~ 1(k개 범주에 똑같이 나뉨).
 * 합이 0이면 null.
 */
export function normalizedEntropy(weights: number[], k = weights.length): number | null {
  const total = weights.reduce((a, b) => a + b, 0);
  if (total <= 0 || k < 2) return null;
  return shannon(weights, total) / Math.log(k);
}

/** 실질 매체 수(Hill number, q=1): exp(H). 똑같이 본 매체가 n개면 n. */
export function effectiveCount(weights: number[]): number {
  const total = weights.reduce((a, b) => a + b, 0);
  return total > 0 ? Math.exp(shannon(weights, total)) : 0;
}

export interface DietResult {
  /** 전체 가중치 합(주당 이용 일수의 합). */
  total: number;
  usedCount: number;
  groupWeight: Record<Group, number>;
  /** 근거 기반 성향 값이 있는 출처의 가중치 합. */
  ratedWeight: number;
  /** ratedWeight / total: 이 진단이 성향을 말할 수 있는 범위. */
  coverage: number;
  /** 근거 기반 출처 안에서 진보·중도·보수 비율. ratedWeight가 0이면 모두 0. */
  sideShare: Record<Side, number>;
  /** 근거 기반 출처의 가중 평균 성향(−1~+1). 없으면 null. */
  avgLean: number | null;
  /** 사용자가 직접 매긴 성향까지 포함한 평균. 직접 매긴 게 없으면 null. */
  avgLeanWithSelf: number | null;
  selfRatedWeight: number;
  /** 성향 균형 0~100 (진보·중도·보수 3범주 정규화 엔트로피). */
  balance: number | null;
  /** 매체 다양성 0~100 (매체 종류 6범주 정규화 엔트로피). */
  variety: number | null;
  /** 실질 매체 수. */
  effectiveSources: number;
  /** 원 출처를 확인하기 어려운 경로의 비중(0~1). */
  unclearShare: number;
  aggregatorShare: number;
  /** 분류 불가 + 분류 없는 언론사 비중(0~1). */
  unratedShare: number;
  /** 스스로 생각하는 위치(÷2) − 실제 평균. 양수면 스스로를 실제보다 보수 쪽으로 봄. 0.5가 자기 위치 척도 한 칸. */
  gap: number | null;
}

export function computeDiet(sources: DietSource[], answers: Answers): DietResult {
  const groupWeight = Object.fromEntries(GROUPS.map((g) => [g, 0])) as Record<Group, number>;
  const sideW: Record<Side, number> = { L: 0, C: 0, R: 0 };
  let total = 0, usedCount = 0, ratedWeight = 0, leanSum = 0;
  let unclear = 0, aggregator = 0, unrated = 0, selfW = 0, selfSum = 0;
  const perSource: number[] = [];

  for (const s of sources) {
    const w = FREQ_WEIGHT[answers.freq[s.id] ?? 0];
    if (!w) continue;
    usedCount++;
    total += w;
    perSource.push(w);
    groupWeight[s.group] += w;
    if (s.origin === "rated" && s.lean !== null) {
      ratedWeight += w;
      leanSum += s.lean * w;
      sideW[sideOf(s.lean)] += w;
    } else if (s.origin === "aggregator") {
      aggregator += w;
    } else if (s.origin === "unclear") {
      unclear += w;
    } else {
      unrated += w;
    }
    const self = answers.selfRated[s.id];
    if (s.selfRatable && self !== undefined && s.origin !== "rated") {
      selfW += w;
      selfSum += self * w;
    }
  }

  const sideShare: Record<Side, number> = ratedWeight
    ? { L: sideW.L / ratedWeight, C: sideW.C / ratedWeight, R: sideW.R / ratedWeight }
    : { L: 0, C: 0, R: 0 };
  const avgLean = ratedWeight ? leanSum / ratedWeight : null;
  const avgLeanWithSelf = selfW ? (leanSum + selfSum) / (ratedWeight + selfW) : null;
  const balance = ratedWeight ? normalizedEntropy(SIDES.map((s) => sideW[s]), 3) : null;
  const variety = total ? normalizedEntropy(GROUPS.map((g) => groupWeight[g]), GROUPS.length) : null;
  const pct = (x: number | null) => (x === null ? null : Math.round(x * 100));

  return {
    total,
    usedCount,
    groupWeight,
    ratedWeight,
    coverage: total ? ratedWeight / total : 0,
    sideShare,
    avgLean,
    avgLeanWithSelf,
    selfRatedWeight: selfW,
    balance: pct(balance),
    variety: pct(variety),
    effectiveSources: effectiveCount(perSource),
    unclearShare: total ? unclear / total : 0,
    aggregatorShare: total ? aggregator / total : 0,
    unratedShare: total ? unrated / total : 0,
    gap: answers.selfPosition !== null && avgLean !== null ? selfToScale(answers.selfPosition) - avgLean : null,
  };
}

/**
 * −2~2 값을 가장 가까운 다섯 단계로. Math.round는 −0.5→0, 0.5→1처럼 한쪽으로 치우치므로
 * 절댓값을 반올림해 진보·보수 양쪽을 똑같이 다룬다.
 */
export function roundLean(v: number): SelfLean {
  const r = Math.sign(v) * Math.round(Math.abs(v));
  return (Math.max(-2, Math.min(2, r)) || 0) as SelfLean;
}
/** 식단 위치(−1~+1)의 이름: 2배 해서 다섯 단계로 반올림. −0.25 → 중도진보, −0.75 → 진보. */
export const leanLabel = (v: number): string => SELF_NAME[roundLean(v * 2)];
