import outletsJson from "../../data/outlets.json";
import platformsJson from "../../data/platforms.json";
import leanSourcesJson from "../../data/lean-sources.json";
import type { DietSource, Group, Outlet, OutletType, Platform } from "./types";

export interface LeanSourceRef {
  id: string;
  /** 짧은 이름(칩에 표시) */
  short: string;
  /** 전체 서지 정보 */
  citation: string;
  url?: string;
  /** 무엇을 어떻게 쟀는지 */
  method: string;
}

export const OUTLETS = outletsJson as Outlet[];
export const PLATFORMS = platformsJson as Platform[];
export const LEAN_SOURCES = leanSourcesJson as LeanSourceRef[];
export const LEAN_SOURCE_BY_ID = Object.fromEntries(LEAN_SOURCES.map((s) => [s.id, s]));

const TYPE_GROUP: Record<OutletType, Group> = { 신문: "신문·통신", 통신: "신문·통신", 방송: "방송", 인터넷: "인터넷 언론" };

export const SOURCES: DietSource[] = [
  ...OUTLETS.map((o): DietSource => ({
    id: o.id,
    name: o.name,
    group: TYPE_GROUP[o.type],
    lean: o.lean,
    origin: o.lean === null ? "unrated-outlet" : "rated",
  })),
  ...PLATFORMS.map((p): DietSource => ({
    id: p.id,
    name: p.name,
    group: p.kind,
    lean: null,
    origin: p.origin,
    selfRatable: p.selfRatable,
  })),
];
export const SOURCE_BY_ID = Object.fromEntries(SOURCES.map((s) => [s.id, s]));
export const OUTLET_BY_ID = Object.fromEntries(OUTLETS.map((o) => [o.id, o]));
export const PLATFORM_BY_ID = Object.fromEntries(PLATFORMS.map((p) => [p.id, p]));
export const KNOWN_IDS = new Set(SOURCES.map((s) => s.id));
/** 성향 값이 하나라도 draft면 화면에 "분류 기준 검토 중"을 띄운다. */
export const LEAN_IS_DRAFT = OUTLETS.some((o) => o.status === "draft");
