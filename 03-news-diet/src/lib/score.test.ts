import { describe, expect, it } from "vitest";
import { computeDiet, effectiveCount, leanLabel, normalizedEntropy, roundLean } from "./score";
import { diagnose, recommend } from "./diagnose";
import { decodeAnswers, encodeAnswers } from "./share";
import { roundShares } from "./format";
import type { Answers, DietSource } from "./types";

// 테스트용 가상 출처. 실제 매체 데이터와 무관하다.
const S: DietSource[] = [
  { id: "l2", name: "가상 진보 신문", group: "신문과 통신", lean: -1, origin: "rated" },
  { id: "l1", name: "가상 진보 방송", group: "방송", lean: -1, origin: "rated" },
  { id: "c0", name: "가상 통신사", group: "신문과 통신", lean: 0, origin: "rated" },
  { id: "r1", name: "가상 보수 방송", group: "방송", lean: 1, origin: "rated" },
  { id: "r2", name: "가상 보수 신문", group: "신문과 통신", lean: 1, origin: "rated" },
  { id: "r2web", name: "가상 보수 인터넷", group: "인터넷 언론", lean: 1, origin: "rated" },
  { id: "nolean", name: "가상 미분류 신문", group: "신문과 통신", lean: null, origin: "unrated-outlet" },
  { id: "portal", name: "가상 포털", group: "포털", lean: null, origin: "aggregator" },
  { id: "yt", name: "가상 정치 유튜브", group: "유튜브와 팟캐스트", lean: null, origin: "unrated", selfRatable: true },
  { id: "comm", name: "가상 커뮤니티", group: "커뮤니티와 SNS", lean: null, origin: "unclear" },
];
const A = (freq: Answers["freq"], extra: Partial<Answers> = {}): Answers => ({ freq, selfRated: {}, selfPosition: null, ...extra });

describe("normalizedEntropy", () => {
  it("한 범주에 몰리면 0, 고르게 나뉘면 1", () => {
    expect(normalizedEntropy([5, 0, 0], 3)).toBe(0);
    expect(normalizedEntropy([1, 1, 1], 3)).toBeCloseTo(1);
  });
  it("두 범주만 반반이면 ln2/ln3 ≈ 0.631", () => {
    expect(normalizedEntropy([1, 0, 1], 3)).toBeCloseTo(Math.log(2) / Math.log(3));
  });
  it("합이 0이면 null", () => {
    expect(normalizedEntropy([0, 0, 0], 3)).toBeNull();
  });
});

describe("effectiveCount", () => {
  it("똑같이 본 매체 n개면 n", () => {
    expect(effectiveCount([3, 3, 3, 3])).toBeCloseTo(4);
    expect(effectiveCount([7])).toBeCloseTo(1);
    expect(effectiveCount([])).toBe(0);
  });
});

describe("roundLean: 진보·보수 대칭", () => {
  it.each([[0.5, 1], [-0.5, -1], [1.49, 1], [-1.49, -1], [0.2, 0], [-0.2, 0], [3, 2], [-3, -2]])("%f → %i", (v, want) => {
    expect(roundLean(v)).toBe(want);
  });
  it("-0이 아닌 0을 돌려준다", () => {
    expect(Object.is(roundLean(-0.2), 0)).toBe(true);
  });
  it("식단 위치(−1~+1) 이름은 2배 해서 다섯 단계로, 양쪽 대칭", () => {
    expect(leanLabel(-0.2)).toBe("중도");
    expect(leanLabel(-0.25)).toBe("중도진보");
    expect(leanLabel(0.25)).toBe("중도보수");
    expect(leanLabel(-0.75)).toBe("진보");
    expect(leanLabel(1)).toBe("보수");
  });
});

describe("computeDiet", () => {
  it("빈 응답이면 모두 0이고 점수는 null", () => {
    const r = computeDiet(S, A({}));
    expect(r.total).toBe(0);
    expect(r.avgLean).toBeNull();
    expect(r.balance).toBeNull();
    expect(r.variety).toBeNull();
  });

  it("빈도 가중치 1·3·7로 가중 평균 성향을 낸다", () => {
    // l2 매일(7) + r1 가끔(1) → (-1*7 + 1*1) / 8 = -0.75
    const r = computeDiet(S, A({ l2: 3, r1: 1 }));
    expect(r.total).toBe(8);
    expect(r.avgLean).toBeCloseTo(-0.75);
    expect(r.sideShare.L).toBeCloseTo(7 / 8);
    expect(r.sideShare.R).toBeCloseTo(1 / 8);
  });

  it("진보·보수를 똑같이 보면 평균 0, 균형은 63", () => {
    const r = computeDiet(S, A({ l2: 2, r2: 2 }));
    expect(r.avgLean).toBe(0);
    expect(r.balance).toBe(63);
  });

  it("거울상 식단은 평균이 정확히 부호만 반대(대칭성)", () => {
    const left = computeDiet(S, A({ l2: 3, l1: 2, c0: 1 }));
    const right = computeDiet(S, A({ r2: 3, r1: 2, c0: 1 }));
    expect(left.avgLean).toBeCloseTo(-(right.avgLean as number));
    expect(left.balance).toBe(right.balance);
  });

  it("세 성향을 똑같이 보면 균형 100", () => {
    expect(computeDiet(S, A({ l1: 2, c0: 2, r1: 2 })).balance).toBe(100);
  });

  it("포털·유튜브·커뮤니티·미분류는 성향 계산에서 빠지고 각자 비율로 잡힌다", () => {
    const r = computeDiet(S, A({ c0: 1, portal: 1, yt: 1, comm: 1, nolean: 1 }));
    expect(r.total).toBe(5);
    expect(r.ratedWeight).toBe(1);
    expect(r.coverage).toBeCloseTo(0.2);
    expect(r.aggregatorShare).toBeCloseTo(0.2);
    expect(r.unclearShare).toBeCloseTo(0.2);
    expect(r.unratedShare).toBeCloseTo(0.4); // 유튜브(분류 불가) + 미분류 언론사
    expect(r.avgLean).toBe(0);
  });

  it("매체 다양성: 여섯 종류를 똑같이 보면 100, 한 종류면 0", () => {
    expect(computeDiet(S, A({ c0: 1, l1: 1, r2web: 1, portal: 1, yt: 1, comm: 1 })).variety).toBe(100);
    expect(computeDiet(S, A({ l2: 3, c0: 3, r2: 3 })).variety).toBe(0);
  });

  it("직접 매긴 성향은 근거 기반 평균과 섞지 않고 따로 계산한다", () => {
    const r = computeDiet(S, A({ c0: 1, yt: 3 }, { selfRated: { yt: 1 } }));
    expect(r.avgLean).toBe(0);
    // 근거 있는 통신사(0, 가중치 1) + 내 느낌 보수(+1, 가중치 7) → 7 / 8
    expect(r.avgLeanWithSelf).toBeCloseTo(7 / 8);
  });

  it("근거 기반 출처에 직접 매긴 값은 무시한다", () => {
    const r = computeDiet(S, A({ c0: 1 }, { selfRated: { c0: 1 } }));
    expect(r.avgLeanWithSelf).toBeNull();
  });

  it("자기 위치 차이 = 자기 위치 ÷ 2 − 식단 평균", () => {
    expect(computeDiet(S, A({ l2: 3 }, { selfPosition: 0 })).gap).toBe(1);
    // 스스로 '진보'(−2 → −1)라고 보고 진보 언론만 보면 차이 0
    expect(computeDiet(S, A({ l2: 3 }, { selfPosition: -2 })).gap).toBe(0);
    expect(computeDiet(S, A({ r2: 3 }, { selfPosition: 1 })).gap).toBe(-0.5);
  });
});

describe("diagnose", () => {
  it("진보 쏠림과 보수 쏠림은 같은 규칙으로 잡힌다", () => {
    const l = diagnose(computeDiet(S, A({ l2: 3 }))).map((t) => t.id);
    const r = diagnose(computeDiet(S, A({ r2: 3 }))).map((t) => t.id);
    expect(l).toContain("dominant-L");
    expect(r).toContain("dominant-R");
    expect(l.length).toBe(r.length);
  });
  it("성향 근거가 없으면 no-rated", () => {
    expect(diagnose(computeDiet(S, A({ comm: 3 }))).map((t) => t.id)).toEqual(expect.arrayContaining(["no-rated", "unclear"]));
  });
  it("중도가 없고 쏠림도 없을 때만 중도 매체를 권한다", () => {
    const even = computeDiet(S, A({ l2: 2, r2: 2 }));
    expect(diagnose(even, ["가상 통신사"]).map((t) => t.id)).toContain("no-center");
    expect(diagnose(even, ["가상 통신사"]).find((t) => t.id === "no-center")?.text).toContain("가상 통신사");
    // 한쪽 쏠림이면 쏠림 진단만 나오고 중도 권유는 겹쳐 나오지 않는다
    expect(diagnose(computeDiet(S, A({ l2: 3 }))).map((t) => t.id)).not.toContain("no-center");
    // 중도가 조금이라도 있으면 나오지 않는다
    expect(diagnose(computeDiet(S, A({ l2: 3, r2: 3, c0: 1 }))).map((t) => t.id)).not.toContain("no-center");
  });
  it("고른 식단이면 balanced 하나", () => {
    const r = computeDiet(S, A({ l1: 2, c0: 2, r1: 2, r2web: 1, portal: 1, yt: 1 }));
    expect(diagnose(r).map((t) => t.id)).toEqual(["balanced"]);
  });
});

describe("recommend", () => {
  it("가장 부족한 성향 쪽에서 아직 안 본 매체를 고른다", () => {
    const a = A({ l2: 3, c0: 2 });
    const rec = recommend(S, a, computeDiet(S, a));
    expect(rec?.side).toBe("R");
    expect(rec?.picks.map((p) => p.id)).toEqual(["r1", "r2", "r2web"]);
  });
  it("매체 종류가 겹치지 않는 것을 먼저 고른다", () => {
    const a = A({ l2: 3, c0: 2 });
    const rec = recommend(S, a, computeDiet(S, a), 2);
    expect(rec?.picks.map((p) => p.group)).toEqual(["방송", "신문과 통신"]);
  });
});

describe("roundShares: 합이 정확히 100", () => {
  it.each([
    [[1, 1, 1]],
    [[2, 1, 1, 1, 1, 1]],
    [[7, 3, 1, 0]],
    [[0.333, 0.333, 0.334]],
    [[13, 7, 3, 3, 1, 0]],
  ])("%j", (values) => {
    const out = roundShares(values);
    expect(out.reduce((a, b) => a + b, 0)).toBe(100);
    out.forEach((v, i) => expect(Math.abs(v - (values[i] / values.reduce((a, b) => a + b, 0)) * 100)).toBeLessThan(1));
  });
  it("소수 부분이 큰 항목부터 1씩 더하고, 같으면 앞 항목부터", () => {
    expect(roundShares([1, 1, 1])).toEqual([34, 33, 33]);
    expect(roundShares([7, 3, 1])).toEqual([64, 27, 9]);
  });
  it("값이 모두 0이면 모두 0", () => {
    expect(roundShares([0, 0])).toEqual([0, 0]);
  });
});

describe("share", () => {
  const ids = new Set(S.map((s) => s.id));
  it("인코딩한 응답을 그대로 되살린다", () => {
    const a = A({ l2: 3, yt: 1 }, { selfRated: { yt: -1 }, selfPosition: -2 });
    expect(decodeAnswers("#" + encodeAnswers(a), ids)).toEqual(a);
  });
  it("includeSelf: false면 자기 위치와 내 느낌을 링크에 담지 않는다", () => {
    const a = A({ l2: 3, yt: 1 }, { selfRated: { yt: -1 }, selfPosition: -2 });
    const hash = encodeAnswers(a, { includeSelf: false });
    expect(hash).not.toMatch(/[?&]?(p|s)=/);
    expect(decodeAnswers("#" + hash, ids)).toEqual(A({ l2: 3, yt: 1 }));
  });
  it("모르는 id와 범위 밖 값은 버린다", () => {
    expect(decodeAnswers("#v=2&d=l2.3~hack.3~r2.9&s=yt.2&p=5", ids)).toEqual(A({ l2: 3 }));
    // v1은 직접 매긴 성향이 −2~+2였던 옛 형식이라 받지 않는다
    expect(decodeAnswers("#v=1&d=l2.3", ids)).toBeNull();
  });
});
