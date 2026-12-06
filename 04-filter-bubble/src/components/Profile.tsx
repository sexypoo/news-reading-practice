import { averageHot, diversity, normalize, oneSideCount } from "../model/recommender";
import type { SimState } from "../model/types";
import { LEANS } from "../model/types";
import { LEAN_CLASS, LEAN_NAME, pct } from "../labels";

const AROUSAL_LABEL = (a: number) => (a > 1 ? "높음" : a > 0.4 ? "보통" : "낮음");

export function Profile({ state }: { state: SimState }) {
  const share = normalize(state.affinity);
  return (
    <div className="profile">
      <ul className="weights" aria-label="성향별 추정 관심도">
        {LEANS.map((l, i) => (
          <li key={l}>
            <span className={`lean ${LEAN_CLASS[l]}`}>{LEAN_NAME[l]}</span>
            <span className="track" aria-hidden="true"><span className={`sw-${LEAN_CLASS[l]}`} style={{ width: pct(share[i]) }} /></span>
            <span className="n">{pct(share[i])}</span>
          </li>
        ))}
      </ul>
      <dl className="stats">
        <div><dt>한쪽 성향 칸</dt><dd>{oneSideCount(state.feed)}<small>/6</small></dd></div>
        <div><dt>성향 다양성</dt><dd>{diversity(state.feed).toFixed(2)}<small>/1</small></dd></div>
        <div><dt>평균 자극성</dt><dd>{averageHot(state.feed).toFixed(2)}<small>/1</small></dd></div>
        <div><dt>자극적 콘텐츠 선호</dt><dd>{AROUSAL_LABEL(state.arousal)}<small>{state.arousal.toFixed(2)}/2</small></dd></div>
      </dl>
    </div>
  );
}
