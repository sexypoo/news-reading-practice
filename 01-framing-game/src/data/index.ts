import outletsJson from "./outlets.json";
import roundsJson from "./rounds.json";
import type { Outlet, Round } from "../types";

export interface LeanSource {
  id: string;
  citation: string;
  url: string;
  period: string;
  appliesTo: string;
  conversion: string;
  list?: string;
  checked: string;
}

// 세 앱 공통 기준(shared/outlets.json)의 복사본. 값은 여기서 고치지 않는다(npm run sync:outlets).
export const OUTLET_DATA = outletsJson as unknown as {
  updatedAt: string;
  method: string;
  caveats: string[];
  sources: LeanSource[];
  outlets: Outlet[];
};
export const SOURCES: Record<string, LeanSource> = Object.fromEntries(OUTLET_DATA.sources.map(s => [s.id, s]));
export const OUTLETS: Record<string, Outlet> = Object.fromEntries(OUTLET_DATA.outlets.map(o => [o.id, o]));
export const ROUNDS = roundsJson.rounds as Round[];
export const COLLECTED_AT = roundsJson.collectedAt;

/** 게임의 정답 판정에 쓰는 쪽. 중도(0)와 분류 없음(null)은 판정에서 뺀다. */
export const leanSide = (outletId: string): "L" | "R" | null => {
  const l = OUTLETS[outletId]?.lean;
  return l === -1 ? "L" : l === 1 ? "R" : null;
};
export const LEAN_NAME = (l: Outlet["lean"]) => l === -1 ? "진보" : l === 1 ? "보수" : l === 0 ? "중도" : "분류 없음";
export const SIDE_NAME = { L: "진보", R: "보수" } as const;
