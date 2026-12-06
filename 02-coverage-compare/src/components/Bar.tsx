import { describe, SIDE_NAME, type Side, type Tally } from "../lib/coverage.ts";

const ORDER: Side[] = ["L", "C", "R", "U"];

// 성향 막대: 칸 사이를 띄우고, 색만으로 구분하지 않도록 아래에 글자 범례(Legend)를 붙인다.
// 버튼 안에도 들어가므로 div가 아니라 span으로 만든다.
export function Bar({ t, thin = false }: { t: Tally; thin?: boolean }) {
  return (
    <span className={`bar${thin ? " thin" : ""}`} role="img" aria-label={`보도한 매체의 성향 분포: ${describe(t)}`}>
      {ORDER.map(s => t.counts[s] > 0 && <span key={s} className={`sw-${s}`} style={{ flex: t.counts[s] }} />)}
    </span>
  );
}

export function Legend({ t }: { t: Tally }) {
  return (
    <p className="legend" aria-hidden="true">
      {ORDER.filter(s => s !== "U" || t.counts.U > 0).map(s => (
        <Lean key={s} side={s}>{SIDE_NAME[s]} {t.counts[s]}곳</Lean>
      ))}
    </p>
  );
}

export function Lean({ side, children }: { side: Side; children: React.ReactNode }) {
  return <span className={`lean ${side}`}>{children}</span>;
}
