import { dominantSide, normalize, oneSideCount, sides } from "../model/recommender";
import type { SimState } from "../model/types";

/** 지금 피드 상태를 한 문장으로 설명한다 */
export function memo(st: SimState): string {
  if (st.clicks === 0) return "아직 아무것도 모릅니다. 첫 화면은 성향마다 한 편씩 골고루 보여 줘요.";
  const one = oneSideCount(st.feed);
  const s = sides(normalize(st.affinity));
  const dom = dominantSide(st.affinity);
  const sideName = dom === "L" ? "진보" : "보수";
  if (one >= 5) return `지금 피드 6개 중 ${one}개가 한쪽 성향이에요. 반대쪽 시각은 거의 보이지 않습니다. 이 시뮬레이터에서는 이 상태를 필터버블이라고 부릅니다.`;
  if (dom && Math.max(s.L, s.R) > 0.5) return `${sideName} 쪽 영상을 더 많이 추천하기 시작했어요. 같은 쪽을 계속 누르면 피드가 더 기울어집니다.`;
  return "아직은 여러 성향이 섞여 있어요.";
}
