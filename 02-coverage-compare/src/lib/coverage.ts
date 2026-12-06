import type { EventsFile, StoryEvent } from "../../pipeline/types.ts";

// shared/outlets.json(세 앱 공통 원본)의 복사본 형식. 값은 방향만: 진보 −1, 중도 0, 보수 +1, 근거 없음 null.
export type Outlet = {
  id: string;
  name: string;
  type: "신문" | "방송" | "통신" | "인터넷";
  lean: -1 | 0 | 1 | null;
  leanSource: string | null;
  leanDetail: string;
  status: "draft" | "confirmed";
};

export type LeanSource = {
  id: string; citation: string; url: string; period: string; appliesTo: string; conversion: string; list?: string; checked: string;
};

export type OutletsFile = { updatedAt: string; method: string; caveats: string[]; sources: LeanSource[]; outlets: Outlet[] };

export type Side = "L" | "C" | "R" | "U";
export const SIDE_NAME: Record<Side, string> = { L: "진보", C: "중도", R: "보수", U: "분류 없음" };

export const sideOf = (lean: Outlet["lean"]): Side => (lean === null ? "U" : lean < 0 ? "L" : lean > 0 ? "R" : "C");

// 블라인드스팟 기준 (화면의 '방법' 섹션에 그대로 공개한다)
export const BLIND = {
  minCovered: 4, // 성향이 분류된 매체 중 4곳 이상이 보도한 사건만 판정
  lowRate: 0.2, // 한쪽 성향 매체의 보도율이 20% 미만이고
  highRate: 0.5, // 반대쪽 성향 매체의 보도율은 50% 이상
  minCheckable: 2, // 보도율을 계산할 수 있는(수집 범위가 충분한) 매체가 그쪽에 2곳 이상
};

export type OutletStatus = "covered" | "related" | "missing" | "unknown";

export type Tally = {
  counts: Record<Side, number>; // 이 사건 묶음에서 보도한 매체 수(분포 막대)
  reach: Record<Side, number>; // 보도했거나 같은 주제의 다른 묶음에서 관련 기사를 낸 매체 수(보도율)
  pool: Record<Side, number>; // 판정 가능한 매체 수(보도함 + 보도 안 함)
  rate: Record<"L" | "R", number | null>; // 보도율
  covered: number; // 성향이 분류된 보도 매체 수
  blind: "L" | "R" | null; // 어느 쪽에서 잘 안 보이는 사건인지
  status: Record<string, OutletStatus>;
};

export function tally(ev: StoryEvent, outlets: Outlet[], data: EventsFile): Tally {
  const counts: Record<Side, number> = { L: 0, C: 0, R: 0, U: 0 };
  const reach: Record<Side, number> = { L: 0, C: 0, R: 0, U: 0 };
  const pool: Record<Side, number> = { L: 0, C: 0, R: 0, U: 0 };
  const status: Record<string, OutletStatus> = {};
  const okFeeds = new Set(data.feeds.filter(f => f.ok).map(f => f.outletId));
  for (const o of outlets) {
    const s = sideOf(o.lean);
    if (ev.outletIds.includes(o.id)) {
      status[o.id] = "covered";
      counts[s]++;
      reach[s]++;
      pool[s]++;
      continue;
    }
    // 한 사건이 여러 묶음으로 쪼개질 수 있어, 같은 주제의 다른 묶음에 기사가 있으면 "보도 안 함"으로 세지 않는다.
    if (ev.relatedOutletIds.includes(o.id)) {
      status[o.id] = "related";
      reach[s]++;
      pool[s]++;
      continue;
    }
    // 이 매체의 수집 기사가 사건 시작 전부터 있어야 "보도하지 않음"이라고 판단한다.
    const span = data.outletSpans[o.id];
    const checkable = okFeeds.has(o.id) && span && span.from <= ev.firstAt && span.to >= ev.firstAt;
    status[o.id] = checkable ? "missing" : "unknown";
    if (checkable) pool[s]++;
  }
  const rateOf = (s: "L" | "R") => (pool[s] >= BLIND.minCheckable ? reach[s] / pool[s] : null);
  const rate = { L: rateOf("L"), R: rateOf("R") };
  const covered = counts.L + counts.C + counts.R;
  let blind: Tally["blind"] = null;
  if (covered >= BLIND.minCovered && rate.L !== null && rate.R !== null) {
    if (rate.L < BLIND.lowRate && rate.R >= BLIND.highRate) blind = "L";
    else if (rate.R < BLIND.lowRate && rate.L >= BLIND.highRate) blind = "R";
  }
  return { counts, reach, pool, rate, covered, blind, status };
}

export const describe = (t: Tally) =>
  (["L", "C", "R", "U"] as Side[]).filter(s => t.counts[s]).map(s => `${SIDE_NAME[s]} ${t.counts[s]}곳`).join(", ");

// 그 성향 매체가 n곳일 때, 블라인드스팟이 되려면 최대 몇 곳까지만 보도해야 하는지(보도율 lowRate 미만).
export const maxCoveringForBlind = (n: number) => Math.max(0, Math.ceil(BLIND.lowRate * n) - 1);
