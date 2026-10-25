import outletsJson from "./outlets.json";
import roundsJson from "./rounds.json";
import type { Outlet, Round } from "../types";

export const OUTLET_DATA = outletsJson as unknown as {
  status: "draft" | "confirmed";
  method: string;
  sources: { id: string; label: string; detail: string; citation: string; url: string }[];
  caveats: string[];
  outlets: Outlet[];
};
export const OUTLETS: Record<string, Outlet> = Object.fromEntries(OUTLET_DATA.outlets.map(o => [o.id, o]));
export const ROUNDS = roundsJson.rounds as Round[];
export const COLLECTED_AT = roundsJson.collectedAt;

export const leanSide = (outletId: string): "L" | "R" | null => {
  const l = OUTLETS[outletId]?.lean;
  return l == null || l === 0 ? null : l < 0 ? "L" : "R";
};
export const SIDE_NAME = { L: "진보", R: "보수" } as const;
