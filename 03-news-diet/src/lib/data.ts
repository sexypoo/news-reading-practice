// data/outlets.json은 ../shared/outlets.json의 복사본이다(세 앱 공통 원본). 여기서 고치지 말고
// 원본을 고친 뒤 `npm run sync-outlets`로 다시 복사한다. data.test.ts가 두 파일이 같은지 검사한다.
import outletsFile from "../../data/outlets.json";
import platformsJson from "../../data/platforms.json";
import type { DietSource, Group, OutletsFile, OutletType, Platform } from "./types";

export const OUTLETS_FILE = outletsFile as OutletsFile;
export const OUTLETS = OUTLETS_FILE.outlets;
export const PLATFORMS = platformsJson as Platform[];
export const LEAN_SOURCES = OUTLETS_FILE.sources;
export const LEAN_SOURCE_BY_ID = Object.fromEntries(LEAN_SOURCES.map((s) => [s.id, s]));

const TYPE_GROUP: Record<OutletType, Group> = { 신문: "신문과 통신", 통신: "신문과 통신", 방송: "방송", 인터넷: "인터넷 언론" };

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
/** 성향 값이 하나라도 draft면 화면에 "분류 기준 검토 중"을 띄운다(지금은 모두 confirmed). */
export const LEAN_IS_DRAFT = OUTLETS.some((o) => o.status === "draft");
