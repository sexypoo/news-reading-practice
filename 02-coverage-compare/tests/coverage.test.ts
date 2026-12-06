import { describe, expect, it } from "vitest";
import { maxCoveringForBlind, tally, type Outlet } from "../src/lib/coverage.ts";
import type { EventsFile, StoryEvent } from "../pipeline/types.js";

const o = (id: string, lean: Outlet["lean"]): Outlet => ({ id, name: id, type: "신문", lean, leanSource: null, leanDetail: "", status: "confirmed" });
const OUTLETS = [o("l1", -1), o("l2", -1), o("l3", -1), o("c1", 0), o("r1", 1), o("r2", 1), o("r3", 1), o("r4", 1), o("u1", null)];
const SPAN = { from: "2026-12-05T00:00:00.000Z", to: "2026-12-06T23:00:00.000Z", count: 10 };

const data = (spans: Record<string, typeof SPAN> = {}): EventsFile => ({
  generatedAt: "2026-12-06T23:00:00.000Z",
  window: { from: "2026-12-04T00:00:00.000Z", to: "2026-12-06T23:00:00.000Z" },
  method: { similarity: "", threshold: 0.15, topicThreshold: 0.08, relatedThreshold: 0.15, minOutlets: 3, maxGapHours: 48 },
  feeds: OUTLETS.map(x => ({ outletId: x.id, url: "", ok: true, items: 10 })),
  articleCount: 0,
  outletSpans: Object.fromEntries(OUTLETS.map(x => [x.id, spans[x.id] ?? SPAN])),
  events: [],
});
const ev = (outletIds: string[], relatedOutletIds: string[] = []): StoryEvent => ({
  id: "e", topicId: "e", title: "", keywords: [], firstAt: "2026-12-06T03:00:00.000Z", lastAt: "2026-12-06T05:00:00.000Z",
  outletIds, relatedOutletIds, articles: [],
});

describe("블라인드스팟 판정", () => {
  it("한쪽 보도율이 20% 미만이고 반대쪽이 50% 이상이면 그쪽 블라인드스팟", () => {
    const t = tally(ev(["r1", "r2", "r3", "c1"]), OUTLETS, data());
    expect(t.rate).toEqual({ L: 0, R: 0.75 });
    expect(t.blind).toBe("L");
  });
  it("보수 쪽도 같은 기준으로 판정한다", () => {
    expect(tally(ev(["l1", "l2", "l3", "c1"]), OUTLETS, data()).blind).toBe("R");
  });
  it("성향이 분류된 보도 매체가 4곳 미만이면 판정하지 않는다", () => {
    expect(tally(ev(["r1", "r2", "u1"]), OUTLETS, data()).blind).toBeNull();
  });
  it("같은 주제에서 관련 기사를 낸 매체는 보도한 것으로 센다", () => {
    const t = tally(ev(["r1", "r2", "r3", "c1"], ["l1"]), OUTLETS, data());
    expect(t.status.l1).toBe("related");
    expect(t.blind).toBeNull(); // 진보 3곳 중 1곳(33%)
  });
  it("사건 전부터 수집되지 않은 매체는 확인할 수 없음으로 빼고, 남은 매체가 2곳 미만이면 판정하지 않는다", () => {
    const late = { from: "2026-12-06T10:00:00.000Z", to: "2026-12-06T23:00:00.000Z", count: 3 };
    const t = tally(ev(["r1", "r2", "r3", "c1"]), OUTLETS, data({ l1: late, l2: late }));
    expect(t.status.l1).toBe("unknown");
    expect(t.pool.L).toBe(1);
    expect(t.rate.L).toBeNull();
    expect(t.blind).toBeNull();
  });
  it("블라인드스팟이 되려면 몇 곳 이하만 보도해야 하는지 계산한다", () => {
    expect(maxCoveringForBlind(4)).toBe(0); // 1/4 = 25%는 20% 이상
    expect(maxCoveringForBlind(7)).toBe(1); // 1/7 ≈ 14%
    expect(maxCoveringForBlind(10)).toBe(1); // 2/10 = 20%는 20% 미만이 아님
  });
});
