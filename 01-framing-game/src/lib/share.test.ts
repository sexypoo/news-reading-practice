import { describe, expect, it } from "vitest";
import { decodeResult, encodeResult, type SharedResult } from "./share";

describe("결과 링크", () => {
  it("인코딩한 결과를 그대로 되읽는다", () => {
    const r: SharedResult = { mode: "deep", correct: 6, total: 9, clueRate: 57, weak: ["angle", "label"] };
    expect(decodeResult(encodeResult(r))).toEqual(r);
  });
  it("단서 비율과 약한 기법이 없어도 된다", () => {
    const r: SharedResult = { mode: "quick", correct: 9, total: 9, weak: [] };
    const hash = encodeResult(r);
    expect(hash).toBe("#result?m=quick&s=9-9");
    expect(decodeResult(hash)).toEqual({ ...r, clueRate: undefined });
  });
  it("결과 링크가 아니거나 값이 이상하면 null", () => {
    expect(decodeResult("")).toBeNull();
    expect(decodeResult("#/techniques")).toBeNull();
    expect(decodeResult("#result?m=hard&s=1-9")).toBeNull();
    expect(decodeResult("#result?m=quick&s=10-9")).toBeNull();
    expect(decodeResult("#result?m=quick&s=-1-9")).toBeNull();
    expect(decodeResult("#result?m=quick&s=1-0")).toBeNull();
    expect(decodeResult("#result?m=quick")).toBeNull();
  });
  it("단서 비율은 0에서 100 사이로 자른다", () => {
    expect(decodeResult("#result?m=deep&s=1-9&c=150")?.clueRate).toBe(100);
  });
});
