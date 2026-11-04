import type { LeanVector } from "../model/types";
import { LEANS } from "../model/types";
import { LEAN_CLASS, LEAN_NAME } from "../labels";

/** 성향 막대(높이 10px, 칸 사이 3px)와 글자 범례. 색만으로 구분하지 않도록 범례에 이름과 수를 함께 쓴다. */
export function LeanBar({ counts, unit = "편" }: { counts: LeanVector; unit?: string }) {
  const text = LEANS.map((l, i) => `${LEAN_NAME[l]} ${counts[i]}${unit}`).join(", ");
  return (
    <div className="leanbar">
      <div className="bar" role="img" aria-label={text}>
        {LEANS.map((l, i) => (counts[i] ? <span key={l} className={`sw-${LEAN_CLASS[l]}`} style={{ flex: counts[i] }} /> : null))}
      </div>
      <ul className="bar-legend" aria-hidden="true">
        {LEANS.map((l, i) => (counts[i] ? <li key={l} className={`lean ${LEAN_CLASS[l]}`}>{LEAN_NAME[l]} {counts[i]}{unit}</li> : null))}
      </ul>
    </div>
  );
}

/** 다섯 성향을 세 색으로: 진보·보수 끝은 진한 색, 중도진보·중도보수는 같은 색의 옅은 칸과 빈 동그라미 */
export function LeanLegend() {
  return (
    <ul className="bar-legend" aria-label="성향 범례">
      {LEANS.map((l) => (
        <li key={l} className={`lean ${LEAN_CLASS[l]}`}>{LEAN_NAME[l]}</li>
      ))}
    </ul>
  );
}
