import { describe, type Side, type Tally } from "../lib/coverage.ts";

const ORDER: Side[] = ["L", "C", "R", "U"];

export function Bar({ t, tall = false }: { t: Tally; tall?: boolean }) {
  const n = ORDER.reduce((s, k) => s + t.counts[k], 0) || 1;
  return (
    <div className={`bar${tall ? " tall" : ""}`} role="img" aria-label={`보도한 매체의 성향 분포: ${describe(t)}`}>
      {ORDER.map(s => t.counts[s] > 0 && <span key={s} className={`bg-${s}`} style={{ width: `${(t.counts[s] / n) * 100}%` }} />)}
    </div>
  );
}

export function Chip({ side, children }: { side: Side; children: React.ReactNode }) {
  return <span className={`chip ${side}`}>{children}</span>;
}
