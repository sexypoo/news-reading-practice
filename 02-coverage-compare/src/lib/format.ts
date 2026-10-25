const dt = new Intl.DateTimeFormat("ko-KR", {
  timeZone: "Asia/Seoul", month: "numeric", day: "numeric", hour: "2-digit", minute: "2-digit", hour12: false,
});
const d = new Intl.DateTimeFormat("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "numeric", day: "numeric" });

export const fmtTime = (iso: string) => dt.format(new Date(iso));
export const fmtDate = (iso: string) => d.format(new Date(iso));
export const pct = (x: number | null) => (x === null ? "–" : `${Math.round(x * 100)}%`);

export function fmtRange(a: string, b: string) {
  const A = fmtTime(a), B = fmtTime(b);
  return A === B ? A : `${A} – ${B}`;
}
