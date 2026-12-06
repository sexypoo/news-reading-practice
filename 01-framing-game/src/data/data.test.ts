import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { leanSide, OUTLET_DATA, OUTLETS, REPORT_RANGE, ROUNDS, SOURCES } from "./index";
import { TECHNIQUES } from "./techniques";

const all = ROUNDS.flatMap(r => [r.pair.L, r.pair.R, ...r.others]);

describe("언론사 분류", () => {
  it("공통 기준(shared/outlets.json)과 같다", () => {
    let shared: unknown;
    try { shared = JSON.parse(readFileSync(new URL("../../../shared/outlets.json", import.meta.url), "utf8")); }
    catch { return; } // 이 앱만 따로 받은 경우
    expect(OUTLET_DATA).toEqual(shared);
  });
  it("성향 값은 -1, 0, 1, null이고 값이 있으면 출처가 있다", () => {
    for (const o of OUTLET_DATA.outlets) {
      expect([-1, 0, 1, null]).toContain(o.lean);
      if (o.lean !== null) expect(SOURCES[o.leanSource ?? ""], o.id).toBeDefined();
    }
  });
});

describe("문제 데이터", () => {
  it("짝의 L은 진보, R은 보수로 분류된 매체다", () => {
    for (const r of ROUNDS) {
      expect(leanSide(r.pair.L.outlet), r.id).toBe("L");
      expect(leanSide(r.pair.R.outlet), r.id).toBe("R");
    }
  });
  it("모든 제목에 언론사, 날짜, 링크가 있고 프레임은 제목 안의 글자다", () => {
    for (const h of all) {
      expect(OUTLETS[h.outlet], h.outlet).toBeDefined();
      expect(Number.isNaN(new Date(h.date).getTime()), h.title).toBe(false);
      expect(h.url).toMatch(/^https?:\/\//);
      for (const f of h.frames) {
        expect(h.title, f.text).toContain(f.text);
        expect(TECHNIQUES[f.tech], f.tech).toBeDefined();
      }
    }
  });
  it("문제 id와 원문 링크가 겹치지 않는다", () => {
    expect(new Set(ROUNDS.map(r => r.id)).size).toBe(ROUNDS.length);
    expect(new Set(all.map(h => h.url)).size).toBe(all.length);
  });
  it("진보와 보수의 단서 단어 수, 기법 종류 합이 같다", () => {
    const sum = (side: "L" | "R", f: (n: (typeof all)[number]) => number) => ROUNDS.reduce((n, r) => n + f(r.pair[side]), 0);
    const frames = (h: (typeof all)[number]) => h.frames.length;
    const techs = (h: (typeof all)[number]) => new Set(h.frames.map(f => f.tech)).size;
    expect(sum("L", frames)).toBe(sum("R", frames));
    expect(sum("L", techs)).toBe(sum("R", techs));
  });
  it("보도 날짜 범위는 데이터에서 계산된다", () => {
    expect(REPORT_RANGE.from <= REPORT_RANGE.to).toBe(true);
    expect(REPORT_RANGE.from).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  });
});
