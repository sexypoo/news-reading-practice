import { useState } from "react";
import type { LeanVector } from "../model/types";
import { LEANS } from "../model/types";
import { LEAN_CLASS, LEAN_NAME } from "../labels";

const MAX_COLS = 20;
const H = 120;
const COL_W = 14;
const GAP = 4;

interface Props {
  history: LeanVector[];
}

/** 클릭 단계별 피드 구성(6칸)을 쌓은 막대로 보여 준다. 마우스·키보드로 한 단계를 고르면 아래에 수치가 나온다. */
export function History({ history }: Props) {
  const offset = Math.max(0, history.length - MAX_COLS);
  const cols = history.slice(offset);
  // 고른 단계는 그때의 기록 길이와 함께 기억한다. 새 클릭이 들어오면 최신 단계를 다시 보여 준다
  const [picked, setPicked] = useState<{ k: number; len: number } | null>(null);
  const setSel = (k: number | null) => setPicked(k === null ? null : { k, len: history.length });
  const active = picked && picked.len === history.length && picked.k < cols.length ? picked.k : cols.length - 1;
  const width = MAX_COLS * (COL_W + GAP);
  const describe = (c: LeanVector) => LEANS.map((l, i) => `${LEAN_NAME[l]} ${c[i]}`).join(" · ");

  return (
    <div className="history">
      <svg viewBox={`0 0 ${width} ${H}`} role="img" aria-label={`최근 ${cols.length}단계의 피드 구성. 표로 보기에서 수치를 확인할 수 있어요.`} onMouseLeave={() => setSel(null)}>
        <line x1={0} x2={width} y1={H - 0.5} y2={H - 0.5} className="axis" />
        {cols.map((c, k) => {
          let y = H;
          const x = k * (COL_W + GAP);
          return (
            <g key={k + offset} onMouseEnter={() => setSel(k)} className={k === active ? "col on" : "col"}>
              <rect x={x - GAP / 2} y={0} width={COL_W + GAP} height={H} className="hit" />
              {LEANS.map((l, i) => {
                const h = (c[i] / 6) * H;
                if (!h) return null;
                y -= h;
                // 칸 사이 2px 틈: 색만으로 구분하지 않도록
                return <rect key={l} x={x} y={y + 1} width={COL_W} height={Math.max(0, h - 2)} rx={2} className={`fill-${LEAN_CLASS[l]}`} />;
              })}
            </g>
          );
        })}
      </svg>
      <div className="row between">
        <span className="label">{offset ? `${offset}번째 클릭부터` : "시작"}</span>
        <span className="label">{history.length - 1}번 클릭</span>
      </div>
      <p className="readout" aria-live="off">
        <b>{active + offset === 0 ? "첫 화면" : `${active + offset}번째 클릭 뒤`}</b> {describe(cols[active])}
      </p>
      <label className="step-range">
        <span className="label">단계 고르기</span>
        <input type="range" min={0} max={cols.length - 1} value={active} onChange={(e) => setSel(+e.target.value)} aria-valuetext={`${active + offset}번째 클릭`} />
      </label>
      <details className="table-view">
        <summary>표로 보기</summary>
        <div className="scroll">
          <table>
            <thead>
              <tr><th scope="col">클릭</th>{LEANS.map((l) => <th scope="col" key={l}>{LEAN_NAME[l]}</th>)}</tr>
            </thead>
            <tbody>
              {cols.map((c, k) => (
                <tr key={k}><th scope="row">{k + offset}</th>{c.map((n, i) => <td key={i}>{n}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
    </div>
  );
}

export function LeanLegend() {
  return (
    <ul className="legend" aria-label="성향 색 범례">
      {LEANS.map((l) => (
        <li key={l}><span className={`sw bg-${LEAN_CLASS[l]}`} aria-hidden="true" />{LEAN_NAME[l]}</li>
      ))}
    </ul>
  );
}
