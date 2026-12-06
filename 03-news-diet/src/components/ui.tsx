import { leanClass, sideText } from "../lib/lean";
import type { Lean } from "../lib/types";

/** 성향 표시: 8px 동그라미 + 글자. 색만으로 구분하지 않는다. */
export function LeanChip({ lean, unknownLabel = "분류 없음" }: { lean: Lean | null; unknownLabel?: string }) {
  return <span className={`lean ${leanClass(lean)}`}>{lean === null ? unknownLabel : sideText(lean)}</span>;
}

export function DraftBadge() {
  return <span className="hl" style={{ backgroundSize: "100% var(--hl-band)", color: "var(--hl-ink)" }}>분류 기준 검토 중</span>;
}

