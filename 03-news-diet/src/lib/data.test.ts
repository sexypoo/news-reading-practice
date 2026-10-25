import { describe, expect, it } from "vitest";
import { LEAN_SOURCE_BY_ID, LEAN_SOURCES, OUTLETS, PLATFORMS, SOURCES } from "./data";

// 데이터 규칙(../shared/DECISIONS.md)을 지키는지 검사한다.
describe("data/outlets.json", () => {
  it("id가 겹치지 않고 공유 링크 구분자(. ~)를 쓰지 않는다", () => {
    const ids = SOURCES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/);
  });
  it("성향 값은 -2~2 정수이거나 null", () => {
    for (const o of OUTLETS) expect(o.lean === null || [-2, -1, 0, 1, 2].includes(o.lean)).toBe(true);
  });
  it("성향 값이 있으면 반드시 출처가 있고, 출처 id는 lean-sources.json에 있다", () => {
    for (const o of OUTLETS) {
      if (o.lean !== null) expect(o.leanSource.length, o.name).toBeGreaterThan(0);
      for (const id of o.leanSource) expect(LEAN_SOURCE_BY_ID[id], `${o.name}: ${id}`).toBeDefined();
    }
  });
  it("status는 draft 또는 confirmed", () => {
    for (const o of OUTLETS) expect(["draft", "confirmed"]).toContain(o.status);
  });
  it("모든 참고 자료에 측정 방법이 적혀 있다", () => {
    for (const s of LEAN_SOURCES) expect(s.method.length).toBeGreaterThan(0);
  });
  it("플랫폼(유튜브·커뮤니티 등)에는 성향 값을 매기지 않는다", () => {
    for (const p of PLATFORMS) expect((p as unknown as { lean?: unknown }).lean).toBeUndefined();
  });
});
