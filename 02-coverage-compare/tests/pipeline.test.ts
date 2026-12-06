import { describe, expect, it } from "vitest";
import { cleanTitle, clusterArticles, isNonEvent, outletSpans } from "../pipeline/cluster.js";
import { buildEventsFile } from "../pipeline/build.js";
import type { Article } from "../pipeline/types.js";

const NOW = "2026-12-06T12:00:00.000Z";
let seq = 0;
const art = (outletId: string, title: string, publishedAt: string | null = "2026-12-06T03:00:00.000Z", extra: Partial<Article> = {}): Article => ({
  id: `a${++seq}`, outletId, title, link: `https://example.com/${seq}`, publishedAt, seenAt: NOW, source: "rss", ...extra,
});

// 서로 다른 사건 둘과 잡음 기사들. 2-gram TF-IDF는 문서 빈도에 기대므로 배경 기사가 어느 정도 있어야 한다.
const background = [
  art("chosun", "국회 예산안 심사 일정 확정"), art("donga", "서울 아파트값 3주 연속 상승"),
  art("hani", "기상청 주말 한파 예보"), art("khan", "대학 수시 합격자 발표"),
  art("yna", "프로야구 자유계약 시장 개막"), art("kmib", "교육부 사교육비 조사 결과"),
];
const eventA = [
  art("chosun", "법무장관 후보 박균택·양부남으로 압축"),
  art("hani", "법무장관 후보에 박균택·양부남 의원 압축"),
  art("yna", "[속보] 법무장관 후보 박균택·양부남 2인 압축"),
  art("khan", "새 법무장관 후보에 박균택·양부남 유력"),
];
const eventB = [
  art("donga", "최형우 전 내무부 장관 별세…향년 91세"),
  art("kmib", "YS 오른팔 최형우 전 내무부 장관 별세"),
  art("segye", "최형우 전 내무장관 별세, 장례위원장 권노갑"),
];

describe("말머리와 비사건 기사", () => {
  it("대표 제목에서 말머리를 뗀다", () => {
    expect(cleanTitle("[속보] 김정은, 단둥 도착")).toBe("김정은, 단둥 도착");
    expect(cleanTitle("[단독][포토] 국회 본회의")).toBe("국회 본회의");
    expect(cleanTitle("김민석 \"차근차근\"(종합2보)")).toBe("김민석 \"차근차근\"");
    expect(cleanTitle("[속보]")).toBe("[속보]");
  });
  it("일정표, 인사, 부고는 사건이 아니다", () => {
    expect(isNonEvent("[오늘의 주요일정]정치(12월 7일 월요일)")).toBe(true);
    expect(isNonEvent("[인사] 국무조정실")).toBe(true);
    expect(isNonEvent("[부고] 홍길동씨 별세")).toBe(true);
    expect(isNonEvent("[속보] 법무장관 후보 압축")).toBe(false);
    expect(isNonEvent("인사청문회 앞둔 한준호")).toBe(false);
  });
});

describe("사건 묶기", () => {
  const events = clusterArticles([...background, ...eventA, ...eventB, art("seoul", "[인사] 국무조정실·국무총리비서실"), art("newsis", "[인사]국무조정실")]);

  it("같은 사건의 제목끼리 묶고, 매체 3곳 미만 묶음은 뺀다", () => {
    expect(events).toHaveLength(2);
    expect(events[0].outletIds.sort()).toEqual(["chosun", "hani", "khan", "yna"]);
    expect(events[1].outletIds.sort()).toEqual(["donga", "kmib", "segye"]);
  });
  it("대표 제목에는 말머리가 없다", () => {
    for (const e of events) expect(e.title).not.toMatch(/^\[/);
  });
  it("서로 다른 사건은 다른 주제다", () => {
    expect(events[0].topicId).not.toBe(events[1].topicId);
  });
  it("묶음 밖이어도 사건과 비슷한 제목을 낸 매체는 관련 매체로 잡는다", () => {
    const withRelated = clusterArticles([...background, ...eventA, art("mbc", "박균택·양부남 법무장관 거론에 국힘 반발")]);
    const e = withRelated.find(x => x.outletIds.includes("chosun"))!;
    expect([...e.outletIds, ...e.relatedOutletIds]).toContain("mbc");
  });
  it("날짜만 있는 기사가 사건 시작 시각을 앞당기지 않는다", () => {
    const list = clusterArticles([...background, ...eventA, art("mbc", "법무장관 후보 박균택·양부남 압축", "2026-12-05T15:00:00.000Z", { dateOnly: true })]);
    const e = list.find(x => x.outletIds.includes("chosun"))!;
    expect(e.firstAt).toBe("2026-12-06T03:00:00.000Z");
  });
});

describe("매체별 수집 범위", () => {
  it("날짜만 있는 기사는 그날 하루(수집 시각까지)를 덮는다", () => {
    const spans = outletSpans([
      art("hani", "a", "2026-12-05T15:00:00.000Z", { dateOnly: true, seenAt: "2026-12-06T20:00:00.000Z" }),
      art("mbc", "b", "2026-12-05T15:00:00.000Z", { dateOnly: true, seenAt: "2026-12-06T09:00:00.000Z" }),
    ]);
    expect(spans.hani).toMatchObject({ from: "2026-12-05T15:00:00.000Z", to: "2026-12-06T14:59:59.999Z" });
    expect(spans.mbc.to).toBe("2026-12-06T09:00:00.000Z");
  });
});

describe("사건 파일 만들기", () => {
  it("기사가 없으면 null을 돌려준다(Math.max() 빈 배열 방지)", () => {
    expect(buildEventsFile([], [], NOW)).toBeNull();
  });
  it("기사가 있으면 시간 창과 사건을 채운다", () => {
    const f = buildEventsFile([...background, ...eventA], [], NOW)!;
    expect(f.events.length).toBeGreaterThan(0);
    expect(Date.parse(f.window.to)).toBeLessThanOrEqual(Date.parse(NOW));
  });
});
