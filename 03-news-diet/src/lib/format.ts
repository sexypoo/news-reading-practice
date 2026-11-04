/** 화면과 공유 이미지가 함께 쓰는 숫자 표기. */
export const fmt = (x: number, d = 2) => (Math.round(x * 10 ** d) / 10 ** d).toString();
/** 부호 있는 숫자. 빼기는 하이픈 대신 진짜 빼기 기호(−)로 쓴다. */
export const signed = (v: number, d = 2) => (v > 0 ? `+${fmt(v, d)}` : v < 0 ? `−${fmt(-v, d)}` : "0");
/** 매체 종류 막대는 흑백 농도로만 구분한다(색은 성향 표시에만). GROUPS 순서와 같다. */
export const GROUP_SHADE = [1, 0.78, 0.6, 0.44, 0.3, 0.18];
