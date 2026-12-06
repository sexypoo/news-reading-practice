/** 화면과 공유 이미지가 함께 쓰는 숫자 표기. */
export const fmt = (x: number, d = 2) => (Math.round(x * 10 ** d) / 10 ** d).toString();
/** 부호 있는 숫자. 빼기는 하이픈 대신 진짜 빼기 기호(−)로 쓴다. */
export const signed = (v: number, d = 2) => (v > 0 ? `+${fmt(v, d)}` : v < 0 ? `−${fmt(-v, d)}` : "0");
export const pct = (x: number) => `${Math.round(x * 100)}%`;
/** 매체 종류 막대는 흑백 농도로만 구분한다(색은 성향 표시에만). GROUPS 순서와 같다. */
export const GROUP_SHADE = [1, 0.78, 0.6, 0.44, 0.3, 0.18];

/**
 * 여러 몫을 정수 퍼센트로 나타내되 합이 정확히 100이 되게 한다(최대 잉여 방식, Hamilton).
 * 먼저 모두 내림하고, 모자란 만큼 소수 부분이 큰 순서로 1씩 더한다. 소수 부분이 같으면 앞 항목부터.
 * 모든 값이 0이면 모두 0을 돌려준다.
 */
export function roundShares(values: number[], total = 100): number[] {
  const sum = values.reduce((a, b) => a + Math.max(0, b), 0);
  if (sum <= 0) return values.map(() => 0);
  const exact = values.map((v) => (Math.max(0, v) / sum) * total);
  const floors = exact.map(Math.floor);
  let left = total - floors.reduce((a, b) => a + b, 0);
  const order = exact.map((x, i) => ({ i, rem: x - Math.floor(x) })).sort((a, b) => b.rem - a.rem || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    floors[i]++;
    left--;
  }
  return floors;
}
