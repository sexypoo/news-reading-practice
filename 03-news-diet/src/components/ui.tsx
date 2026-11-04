import { SIDE_NAME, sideOf } from "../lib/score";
import type { Lean, SelfLean } from "../lib/types";

/** 자기 위치 5단계 표시 색. 진보 쪽 둘은 보라, 중도는 회색, 보수 쪽 둘은 황토(세기는 글자로만 구분). */
const SELF_VAR: Record<SelfLean, string> = { [-2]: "--lib", [-1]: "--lib", 0: "--mid", 1: "--con", 2: "--con" };
export const selfColor = (s: SelfLean) => `var(${SELF_VAR[s]})`;
export const leanClass = (lean: Lean | null): string => (lean === null ? "N" : sideOf(lean));

/** 언론사 성향 이름. 근거가 방향만 알려 주므로 '약간/매우' 같은 세기 없이 진보, 중도, 보수만 말한다. */
export const sideText = (lean: Lean) => SIDE_NAME[sideOf(lean)];

/** 성향 표시: 8px 동그라미 + 글자. 색만으로 구분하지 않는다. */
export function LeanChip({ lean, unknownLabel = "분류 없음" }: { lean: Lean | null; unknownLabel?: string }) {
  return <span className={`lean ${leanClass(lean)}`}>{lean === null ? unknownLabel : sideText(lean)}</span>;
}

export function DraftBadge() {
  return <span className="hl" style={{ backgroundSize: "100% var(--hl-band)", color: "var(--hl-ink)" }}>분류 기준 검토 중</span>;
}

export const pct = (x: number) => `${Math.round(x * 100)}%`;
