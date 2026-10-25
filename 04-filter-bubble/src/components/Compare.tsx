import { useMemo, useState } from "react";
import { averageOneSide, partisanHotPicker, pickRandom } from "../model/policies";
import { PRESETS } from "../model/presets";
import { pct } from "../labels";

const CLICKS = 30;
const USERS = 300;
const W = 640, H = 260, PAD = { l: 44, r: 120, t: 12, b: 34 };
const Y0 = 0.4, Y1 = 1;

interface Series { id: string; name: string; short: string; tone: "strong" | "weak"; dashed: boolean; values: number[] }

/** 가정과 사용자 행동을 바꿔 가며 가상 사용자 300명씩 돌린 결과. 같은 시드라 매번 같다. */
export function Compare() {
  const series = useMemo<Series[]>(() => {
    const partisan = (u: number) => partisanHotPicker(u % 2 ? 1 : -1);
    const random = () => pickRandom;
    return [
      { id: "rp", name: "강한 가정 · 한쪽만 클릭", short: "강한·한쪽만", tone: "strong", dashed: false, values: averageOneSide(PRESETS.rabbit.params, partisan, CLICKS, USERS) },
      { id: "rr", name: "강한 가정 · 아무거나 클릭", short: "강한·무작위", tone: "strong", dashed: true, values: averageOneSide(PRESETS.rabbit.params, random, CLICKS, USERS) },
      { id: "ap", name: "약한 가정 · 한쪽만 클릭", short: "약한·한쪽만", tone: "weak", dashed: false, values: averageOneSide(PRESETS.audit.params, partisan, CLICKS, USERS) },
      { id: "ar", name: "약한 가정 · 아무거나 클릭", short: "약한·무작위", tone: "weak", dashed: true, values: averageOneSide(PRESETS.audit.params, random, CLICKS, USERS) },
    ];
  }, []);
  const [hover, setHover] = useState<number | null>(null);
  const x = (k: number) => PAD.l + (k / CLICKS) * (W - PAD.l - PAD.r);
  const y = (v: number) => PAD.t + (1 - (v - Y0) / (Y1 - Y0)) * (H - PAD.t - PAD.b);
  const at = hover ?? CLICKS;

  // 오른쪽 끝 직접 라벨이 겹치지 않게 최소 간격을 둔다
  const ends = series.map((s) => ({ id: s.id, y: y(s.values[CLICKS]) })).sort((a, b) => a.y - b.y);
  for (let i = 1; i < ends.length; i++) ends[i].y = Math.max(ends[i].y, ends[i - 1].y + 15);
  const labelY = Object.fromEntries(ends.map((e) => [e.id, e.y]));

  const onMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * W;
    const k = Math.round(((px - PAD.l) / (W - PAD.l - PAD.r)) * CLICKS);
    setHover(Math.max(0, Math.min(CLICKS, k)));
  };

  return (
    <figure className="compare">
      <ul className="legend">
        {series.map((s) => (
          <li key={s.id}><svg width="26" height="10" aria-hidden="true"><line x1="1" x2="25" y1="5" y2="5" className={`ln ${s.tone} ${s.dashed ? "dash" : ""}`} /></svg>{s.name}</li>
        ))}
      </ul>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="클릭 수에 따른 피드의 한쪽 성향 비율. 아래 표에 같은 수치가 있어요." onPointerMove={onMove} onPointerLeave={() => setHover(null)}>
        {[0.5, 0.6, 0.7, 0.8, 0.9, 1].map((v) => (
          <g key={v}>
            <line x1={PAD.l} x2={W - PAD.r} y1={y(v)} y2={y(v)} className="grid" />
            <text x={PAD.l - 8} y={y(v) + 4} className="tick" textAnchor="end">{pct(v)}</text>
          </g>
        ))}
        {[0, 10, 20, 30].map((k) => <text key={k} x={x(k)} y={H - PAD.b + 18} className="tick" textAnchor="middle">{k}</text>)}
        <text x={(PAD.l + W - PAD.r) / 2} y={H - 2} className="tick" textAnchor="middle">클릭 수</text>
        {hover !== null && <line x1={x(at)} x2={x(at)} y1={PAD.t} y2={H - PAD.b} className="cross" />}
        {series.map((s) => (
          <g key={s.id}>
            <polyline points={s.values.map((v, k) => `${x(k)},${y(v)}`).join(" ")} className={`ln ${s.tone} ${s.dashed ? "dash" : ""}`} />
            <circle cx={x(at)} cy={y(s.values[at])} r={4} className={`dot ${s.tone}`} />
            <text x={W - PAD.r + 8} y={labelY[s.id] + 4} className="end">{pct(s.values[CLICKS])} {s.short}</text>
          </g>
        ))}
      </svg>
      <p className="readout">
        <b>{at === 0 ? "첫 화면" : `${at}번 클릭 뒤`}</b>{" "}
        {series.map((s) => `${s.name} ${pct(s.values[at])}`).join(" · ")}
      </p>
      <details className="table-view">
        <summary>표로 보기</summary>
        <div className="scroll">
          <table>
            <thead><tr><th scope="col">클릭</th>{series.map((s) => <th scope="col" key={s.id}>{s.name}</th>)}</tr></thead>
            <tbody>
              {[0, 5, 10, 15, 20, 25, 30].map((k) => (
                <tr key={k}><th scope="row">{k}</th>{series.map((s) => <td key={s.id}>{pct(s.values[k])}</td>)}</tr>
              ))}
            </tbody>
          </table>
        </div>
      </details>
      <figcaption className="muted">
        가상 사용자 {USERS}명씩 돌린 평균입니다. "한쪽만 클릭"은 절반은 진보 쪽, 절반은 보수 쪽에서 가장 자극적인 영상을 누르는 사용자, "아무거나 클릭"은 피드에서 무작위로 누르는 사용자예요.
        세로축은 피드 6칸 중 진보 또는 보수 한쪽이 차지한 비율이고, 첫 화면은 약 47%에서 시작합니다.
      </figcaption>
    </figure>
  );
}
