import { SIDE_NAME, SIDES, sideOf, type DietResult, type Side } from "./score";
import type { Answers, DietSource } from "./types";

export interface Tip {
  id: string;
  /** 화면에 공개하는 규칙(어떤 조건에서 이 진단이 나오는지). */
  rule: string;
  text: string;
}

const pct = (x: number) => `${Math.round(x * 100)}%`;

/**
 * 규칙 기반 진단. 모든 규칙과 기준값을 RULES로 공개한다.
 * 진보·보수 쏠림은 같은 기준(65%)과 같은 문장으로 다룬다.
 */
export const THRESHOLDS = {
  dominantSide: 0.65,
  lowCoverage: 0.5,
  youtube: 0.35,
  unclear: 0.3,
  portal: 0.5,
  lowVariety: 40,
  /** 자기 위치 척도 한 칸 = 식단 척도 0.5 */
  gap: 0.5,
} as const;

/**
 * centerNames: 지금 데이터에서 중도로 분류된 언론사 이름. 근거 있는 매체 중 중도는 방송 몇 곳뿐이라
 * '중도 비중이 낮다'는 거의 모든 사람에게 해당한다. 그래서 중도가 아예 없고, 한쪽 쏠림 진단도
 * 나오지 않았을 때만 중도 매체를 권한다.
 */
export function diagnose(r: DietResult, centerNames: string[] = []): Tip[] {
  const tips: Tip[] = [];
  if (!r.total) return tips;
  const T = THRESHOLDS;

  if (!r.ratedWeight) {
    tips.push({
      id: "no-rated",
      rule: "성향 근거가 있는 언론사를 하나도 고르지 않음",
      text: "고른 출처 중에 성향 근거 자료가 있는 언론사가 없어서, 성향 위치는 계산하지 않았어요. 포털이나 유튜브에서 본 기사라도 원래 어느 언론사 기사인지 확인해 보세요.",
    });
  } else if (r.coverage < T.lowCoverage) {
    tips.push({
      id: "low-coverage",
      rule: `성향을 판단할 수 있는 비중 < ${pct(T.lowCoverage)}`,
      text: `내 식단 중 성향을 판단할 수 있는 건 ${pct(r.coverage)}뿐이에요. 성향 위치는 이 일부만 보고 계산했으니 참고만 하세요.`,
    });
  }

  if (r.ratedWeight) {
    const dom = (["L", "R"] as Side[]).find((s) => r.sideShare[s] >= T.dominantSide);
    if (dom) {
      const other: Side = dom === "L" ? "R" : "L";
      tips.push({
        id: `dominant-${dom}`,
        rule: `진보 또는 보수 비중 ≥ ${pct(T.dominantSide)} (양쪽 같은 기준)`,
        text: `성향을 알 수 있는 출처의 ${pct(r.sideShare[dom])}가 ${SIDE_NAME[dom]} 쪽이에요. 같은 사건을 ${SIDE_NAME[other]} 쪽 매체는 어떻게 다루는지 일주일에 몇 번만 비교해 봐도 시야가 넓어집니다.`,
      });
    }
    if (!dom && r.sideShare.C === 0) {
      const names = centerNames.length ? ` 지금 기준에서 중도로 분류된 곳은 ${centerNames.join(", ")}처럼 시청자 성향이 고르게 섞인 방송뿐이에요.` : "";
      tips.push({
        id: "no-center",
        rule: "중도 언론사가 하나도 없고, 진보나 보수 쏠림 진단에도 해당하지 않음",
        text: `식단에 중도로 분류된 언론사가 없어요.${names} 같은 사건을 이런 채널에서도 한 번 확인해 보면 양쪽 보도의 차이가 더 잘 보여요.`,
      });
    }
  }

  const yt = r.groupWeight["유튜브와 팟캐스트"] / r.total;
  if (yt >= T.youtube) {
    tips.push({
      id: "youtube",
      rule: `유튜브 비중 ≥ ${pct(T.youtube)}`,
      text: `유튜브 비중이 ${pct(yt)}예요. 추천 알고리즘은 이미 본 것과 비슷한 영상을 계속 보여 주기 쉬워요. 가끔은 검색으로 직접 다른 관점을 찾아보세요.`,
    });
  }
  if (r.unclearShare >= T.unclear) {
    tips.push({
      id: "unclear",
      rule: `커뮤니티, SNS, 메신저 비중 ≥ ${pct(T.unclear)}`,
      text: `원 출처를 확인하기 어려운 경로(커뮤니티, SNS, 메신저)가 ${pct(r.unclearShare)}예요. 캡처나 요약으로 받은 소식은 원문 기사와 언론사, 날짜부터 확인하세요.`,
    });
  }
  if (r.aggregatorShare >= T.portal) {
    tips.push({
      id: "portal",
      rule: `포털 비중 ≥ ${pct(T.portal)}`,
      text: `포털 비중이 ${pct(r.aggregatorShare)}예요. 포털은 여러 언론사 기사를 모아 보여 주므로, 기사를 볼 때 어느 언론사 기사인지 이름을 먼저 확인하는 습관을 들여 보세요.`,
    });
  }
  if (r.variety !== null && r.variety < T.lowVariety && r.usedCount > 0) {
    tips.push({
      id: "low-variety",
      rule: `매체 다양성 < ${T.lowVariety}`,
      text: "뉴스를 접하는 경로가 한두 종류에 몰려 있어요. 신문, 방송, 인터넷 언론 중 안 쓰는 경로를 하나 더해 보세요.",
    });
  }
  if (r.gap !== null && Math.abs(r.gap) >= T.gap) {
    const dir = r.gap < 0 ? "진보" : "보수";
    tips.push({
      id: "gap",
      rule: `|스스로 생각하는 위치 ÷ 2 − 식단 위치| ≥ ${T.gap} (자기 위치 한 칸)`,
      text: `스스로 생각하는 위치와 실제 식단이 한 칸(0.5) 이상 떨어져 있어요(스스로를 식단보다 ${dir} 쪽으로 봄). 내가 고른 매체가 내 생각과 다른 방향의 이야기를 들려주고 있을 수 있어요.`,
    });
  }

  if (!tips.length) {
    tips.push({
      id: "balanced",
      rule: "위 조건에 하나도 해당하지 않음",
      text: "성향과 매체 종류가 고르게 섞인 식단이에요. 지금처럼 같은 사건을 여러 출처로 교차 확인하는 습관을 유지하세요.",
    });
  }
  return tips;
}

/** 진단 규칙 목록(계산 방법 화면용). */
export const RULES: string[] = [
  `성향 근거가 있는 언론사가 없으면 성향 위치를 계산하지 않음`,
  `성향을 판단할 수 있는 비중 < ${pct(THRESHOLDS.lowCoverage)}이면 '참고만' 안내`,
  `진보 또는 보수 비중 ≥ ${pct(THRESHOLDS.dominantSide)}이면 반대쪽 비교 권유 (양쪽 같은 기준)`,
  `중도 언론사가 하나도 없고 쏠림 진단에도 해당하지 않으면 중도 매체 권유 (근거 있는 매체 중 중도가 방송 몇 곳뿐이라 '비중이 낮다'로는 묻지 않음)`,
  `유튜브 비중 ≥ ${pct(THRESHOLDS.youtube)}이면 추천 알고리즘 안내`,
  `커뮤니티, SNS, 메신저 비중 ≥ ${pct(THRESHOLDS.unclear)}이면 원문 확인 안내`,
  `포털 비중 ≥ ${pct(THRESHOLDS.portal)}이면 언론사 이름 확인 안내`,
  `매체 다양성 < ${THRESHOLDS.lowVariety}이면 경로 추가 권유`,
  `스스로 생각하는 위치(÷2)와 식단 위치 차이 ≥ ${THRESHOLDS.gap}(자기 위치 한 칸)이면 차이 안내`,
];

/**
 * 보완 매체 추천: 근거 기반 성향 값이 있는 언론사 중에서
 * (1) 지금 식단에서 비중이 가장 낮은 성향 쪽(동률이면 중도 → 진보 → 보수 순)이고
 * (2) 아직 보지 않는 곳을, (3) 매체 종류가 겹치지 않게 최대 limit개.
 */
export function recommend(sources: DietSource[], answers: Answers, r: DietResult, limit = 3): { side: Side; picks: DietSource[] } | null {
  if (!r.ratedWeight) return null;
  const order: Side[] = ["C", "L", "R"];
  const side = [...SIDES].sort((a, b) => r.sideShare[a] - r.sideShare[b] || order.indexOf(a) - order.indexOf(b))[0];
  const candidates = sources.filter((s) => s.origin === "rated" && s.lean !== null && sideOf(s.lean) === side && !answers.freq[s.id]);
  const picks: DietSource[] = [];
  const seen = new Set<string>();
  for (const c of candidates) {
    if (seen.has(c.group)) continue;
    seen.add(c.group);
    picks.push(c);
    if (picks.length >= limit) break;
  }
  for (const c of candidates) {
    if (picks.length >= limit) break;
    if (!picks.includes(c)) picks.push(c);
  }
  return picks.length ? { side, picks } : null;
}
