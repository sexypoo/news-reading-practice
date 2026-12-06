import { describe, expect, it } from "vitest";
import { dayRange, formatDay, formatDayRange, formatMonthSpan, highlight, seoulDay, tokenize } from "./text";
import type { Frame } from "../types";

const title = "외국인 건보 흑자 9천억…중국인만 적자";
const frames: Frame[] = [{ text: "흑자 9천억", tech: "number" }, { text: "중국인만 적자", tech: "contrast" }];

describe("highlight", () => {
  it("프레임 구간과 나머지 구간으로 나누고, 이어 붙이면 원래 제목이 된다", () => {
    const segs = highlight(title, frames);
    expect(segs.map(s => s.text).join("")).toBe(title);
    expect(segs.filter(s => s.tech).map(s => s.text)).toEqual(["흑자 9천억", "중국인만 적자"]);
  });
  it("제목에 없는 프레임은 무시한다", () => {
    expect(highlight("가나다", [{ text: "라마", tech: "verb" }])).toEqual([{ text: "가나다", start: 0 }]);
  });
  it("겹치는 프레임은 앞의 것을 따른다", () => {
    const segs = highlight("가나다라", [{ text: "가나다", tech: "verb" }, { text: "다라", tech: "label" }]);
    expect(segs.map(s => [s.text, s.tech])).toEqual([["가나다", "verb"], ["라", undefined]]);
  });
});

describe("tokenize", () => {
  it("띄어쓰기와 말줄임표를 경계로 단어를 나누고 프레임과 겹치는 단어에 기법을 붙인다", () => {
    const { tokens, parts } = tokenize(title, frames);
    expect(tokens.map(t => t.text)).toEqual(["외국인", "건보", "흑자", "9천억", "중국인만", "적자"]);
    expect(tokens.map(t => t.tech)).toEqual([undefined, undefined, "number", "number", "contrast", "contrast"]);
    expect(parts.map(p => (typeof p === "string" ? p : p.text)).join("")).toBe(title);
    for (const t of tokens) expect(title.slice(t.start, t.end)).toBe(t.text);
  });
  it("마침표 여러 개와 가운데점 여러 개도 경계로 본다", () => {
    expect(tokenize("가...나···다", []).tokens.map(t => t.text)).toEqual(["가", "나", "다"]);
  });
});

describe("날짜", () => {
  it("ISO 시각을 서울 날짜로 바꾼다", () => {
    expect(seoulDay("2026-10-25T16:00:00Z")).toBe("2026-10-26");
    expect(seoulDay("2026-10-25T14:33:00+09:00")).toBe("2026-10-25");
    expect(seoulDay("2026-10-25")).toBe("2026-10-25");
  });
  it("가장 이른 날과 늦은 날을 찾는다", () => {
    expect(dayRange(["2026-10-25T10:00:00+09:00", "2026-10-23T09:00:00+09:00", "2026-10-26T01:00:00+09:00"]))
      .toEqual({ from: "2026-10-23", to: "2026-10-26" });
  });
  it("범위를 한국어로 쓴다", () => {
    expect(formatDayRange({ from: "2026-10-23", to: "2026-10-26" })).toBe("2026년 10월 23일부터 26일까지");
    expect(formatDayRange({ from: "2026-10-30", to: "2026-11-02" })).toBe("2026년 10월 30일부터 11월 2일까지");
    expect(formatDayRange({ from: "2026-12-30", to: "2027-01-02" })).toBe("2026년 12월 30일부터 2027년 1월 2일까지");
    expect(formatDayRange({ from: "2026-10-23", to: "2026-10-23" })).toBe("2026년 10월 23일");
    expect(formatMonthSpan({ from: "2026-10-23", to: "2026-10-26" })).toBe("2026년 10월");
    expect(formatMonthSpan({ from: "2026-10-30", to: "2026-11-02" })).toBe("2026년 10월부터 11월");
    expect(formatDay("2026-10-25")).toBe("2026년 10월 25일");
  });
});
