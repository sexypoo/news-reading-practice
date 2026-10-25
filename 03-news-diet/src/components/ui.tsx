import { LEAN_NAME, sideOf } from "../lib/score";
import type { Lean } from "../lib/types";

const LEAN_VAR: Record<Lean, string> = { [-2]: "--l2", [-1]: "--l1", 0: "--c0", 1: "--r1", 2: "--r2" };
export const leanColor = (lean: Lean | null) => (lean === null ? "transparent" : `var(${LEAN_VAR[lean]})`);
export const leanClass = (lean: Lean | null): string => (lean === null ? "N" : sideOf(lean));

/** 성향 칩: 색만이 아니라 글자로도 성향을 알려 준다(색각 이상 대응). */
export function LeanChip({ lean, name, unknownLabel = "분류 불가" }: { lean: Lean | null; name?: string; unknownLabel?: string }) {
  const text = lean === null ? unknownLabel : LEAN_NAME[lean];
  return (
    <span className={`chip ${leanClass(lean)}`}>
      {name ? `${name} · ${text}` : text}
    </span>
  );
}

export function DraftBadge() {
  return (
    <span className="badge" title="성향 분류 기준은 아직 확정되지 않았습니다">
      분류 기준 검토 중
    </span>
  );
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;
export const fmt = (x: number, d = 2) => (Math.round(x * 10 ** d) / 10 ** d).toString();
