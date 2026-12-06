const dt = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false,
});
const d = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "numeric", day: "numeric" });

export const fmtTime = (iso: string) => dt.format(new Date(iso));
export const fmtDate = (iso: string) => d.format(new Date(iso));
export const pct = (x: number | null) => (x === null ? "–" : `${Math.round(x * 100)}%`);

export function fmtRange(a: string, b: string) {
  const A = fmtTime(a), B = fmtTime(b);
  return A === B ? A : `${A} – ${B}`;
}

const full = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false,
});
const longDay = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", month: "long", day: "numeric" });
// "2026년 12월 7일 07:12"처럼 연도까지 쓴 시각
export const fmtFull = (iso: string) => full.format(new Date(iso));
export const fmtLongDay = (iso: string) => longDay.format(new Date(iso));
