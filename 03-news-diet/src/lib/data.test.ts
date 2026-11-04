import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { LEAN_SOURCE_BY_ID, LEAN_SOURCES, OUTLETS, PLATFORMS, SOURCES } from "./data";

const SHARED = new URL("../../../shared/outlets.json", import.meta.url);
const LOCAL = new URL("../../data/outlets.json", import.meta.url);

// 데이터 규칙(../shared/DECISIONS.md)을 지키는지 검사한다.
describe("data/outlets.json", () => {
  it.skipIf(!existsSync(SHARED))("shared/outlets.json과 글자 하나까지 같다(프로젝트 안에서 따로 고치지 않음)", () => {
    expect(readFileSync(LOCAL, "utf8")).toBe(readFileSync(SHARED, "utf8"));
  });
  it("id가 겹치지 않고 공유 링크 구분자(. ~)를 쓰지 않는다", () => {
    const ids = SOURCES.map((s) => s.id);
    expect(new Set(ids).size).toBe(ids.length);
    for (const id of ids) expect(id).toMatch(/^[a-z0-9-]+$/);
  });
  it("성향 값은 방향만: -1, 0, 1 또는 null", () => {
    for (const o of OUTLETS) expect([-1, 0, 1, null]).toContain(o.lean);
  });
  it("성향 값이 있으면 출처가 있고, 출처 id는 sources에 있다. 없으면 출처도 null", () => {
    for (const o of OUTLETS) {
      if (o.lean === null) expect(o.leanSource, o.name).toBeNull();
      else expect(LEAN_SOURCE_BY_ID[o.leanSource ?? ""], `${o.name}: ${o.leanSource}`).toBeDefined();
      expect(o.leanDetail.length, o.name).toBeGreaterThan(0);
    }
  });
  it("방송은 갤럽, 신문과 통신·인터넷은 빅카인즈만 쓴다(매체 유형마다 대표 출처 하나)", () => {
    for (const o of OUTLETS) {
      if (!o.leanSource) continue;
      if (o.type === "방송") expect(o.leanSource, o.name).toMatch(/^gallup-\d{4}q\d$/);
      else expect(o.leanSource, o.name).toMatch(/^bigkinds-(expert|lit)$/);
    }
  });
  it("status는 draft 또는 confirmed", () => {
    for (const o of OUTLETS) expect(["draft", "confirmed"]).toContain(o.status);
  });
  it("모든 참고 자료에 조사 시점과 환산 방법이 적혀 있다", () => {
    for (const s of LEAN_SOURCES) {
      expect(s.period.length).toBeGreaterThan(0);
      expect(s.conversion.length).toBeGreaterThan(0);
    }
  });
  it("플랫폼(유튜브·커뮤니티 등)에는 성향 값을 매기지 않는다", () => {
    for (const p of PLATFORMS) expect((p as unknown as { lean?: unknown }).lean).toBeUndefined();
  });
});
