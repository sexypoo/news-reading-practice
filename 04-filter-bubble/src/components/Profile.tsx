import { averageHot, diversity, dominantSide, normalize, oneSideCount, sides } from "../model/recommender";
import type { SimState } from "../model/types";
import { LEANS } from "../model/types";
import { LEAN_CLASS, LEAN_NAME, pct } from "../labels";

const AROUSAL_LABEL = (a: number) => (a > 1 ? "높음" : a > 0.4 ? "보통" : "낮음");

function memo(st: SimState): string {
  if (st.clicks === 0) return "아직 아무것도 모릅니다. 첫 화면은 성향마다 한 편씩 골고루 보여 줘요.";
  const one = oneSideCount(st.feed);
  const s = sides(normalize(st.affinity));
  const dom = dominantSide(st.affinity);
  const sideName = dom === "L" ? "진보" : "보수";
  if (one >= 5) return `지금 피드 6개 중 ${one}개가 한쪽 성향이에요. 반대쪽 시각은 거의 보이지 않습니다. 이 시뮬레이터에서는 이 상태를 필터버블이라고 부릅니다.`;
  if (dom && Math.max(s.L, s.R) > 0.5) return `${sideName} 쪽 영상을 더 많이 추천하기 시작했어요. 같은 쪽을 계속 누르면 피드가 더 기울어집니다.`;
  return "아직은 여러 성향이 섞여 있어요.";
}

export function Profile({ state }: { state: SimState }) {
  const share = normalize(state.affinity);
  return (
    <div className="memo">
      <h3 className="label">알고리즘이 추정한 나</h3>
      <ul className="weights">
        {LEANS.map((l, i) => (
          <li className="w" key={l}>
            <span>{LEAN_NAME[l]}</span>
            <span className="bar" aria-hidden="true"><span className={`bg-${LEAN_CLASS[l]}`} style={{ width: pct(share[i]) }} /></span>
            <span className="n">{pct(share[i])}</span>
          </li>
        ))}
      </ul>
      <p>자극적 콘텐츠 선호: <b>{AROUSAL_LABEL(state.arousal)}</b> <span className="muted">({state.arousal.toFixed(2)} / 2)</span></p>
      <dl className="stats">
        <div><dt>한쪽 성향 칸</dt><dd>{oneSideCount(state.feed)}<small> / 6</small></dd></div>
        <div><dt>성향 다양성</dt><dd>{diversity(state.feed).toFixed(2)}<small> / 1</small></dd></div>
        <div><dt>평균 자극성</dt><dd>{averageHot(state.feed).toFixed(2)}<small> / 1</small></dd></div>
      </dl>
      <p className="muted">{memo(state)}</p>
    </div>
  );
}
