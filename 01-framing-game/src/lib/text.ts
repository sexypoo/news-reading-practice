import type { Frame, TechId } from "../types";

export interface Segment { text: string; start: number; tech?: TechId }
export interface Token { i: number; text: string; start: number; end: number; tech?: TechId }

/** 제목 안에서 각 프레임이 차지하는 글자 범위. 같은 말이 여러 번 나오면 첫 번째만 쓴다. */
function frameRanges(title: string, frames: Frame[]) {
  return frames
    .map(f => ({ s: title.indexOf(f.text), e: title.indexOf(f.text) + f.text.length, tech: f.tech }))
    .filter(r => r.s >= 0)
    .sort((a, b) => a.s - b.s);
}

/** 형광펜 표시용: 제목을 프레임 구간과 나머지 구간으로 나눈다. */
export function highlight(title: string, frames: Frame[]): Segment[] {
  const out: Segment[] = [];
  let at = 0;
  for (const r of frameRanges(title, frames)) {
    if (r.s < at) continue; // 겹치는 프레임은 앞의 것을 따른다
    if (r.s > at) out.push({ text: title.slice(at, r.s), start: at });
    out.push({ text: title.slice(r.s, r.e), start: r.s, tech: r.tech });
    at = r.e;
  }
  if (at < title.length) out.push({ text: title.slice(at), start: at });
  return out;
}

// 띄어쓰기와 말줄임표(…, ..., ···)를 단어 경계로 본다.
const SEP = /(\s+|…+|\.{2,}|·{2,})/;

/** 단서 찾기용: 제목을 누를 수 있는 단어로 나누고, 프레임과 겹치는 단어에 기법을 붙인다. */
export function tokenize(title: string, frames: Frame[]): { parts: (Token | string)[]; tokens: Token[] } {
  const ranges = frameRanges(title, frames);
  const parts: (Token | string)[] = [];
  const tokens: Token[] = [];
  let at = 0;
  for (const piece of title.split(SEP)) {
    if (!piece) continue;
    if (SEP.test(piece) && piece.match(SEP)?.[0] === piece) parts.push(piece);
    else {
      const tok: Token = { i: tokens.length, text: piece, start: at, end: at + piece.length };
      tok.tech = ranges.find(r => r.s < tok.end && tok.start < r.e)?.tech;
      tokens.push(tok);
      parts.push(tok);
    }
    at += piece.length;
  }
  return { parts, tokens };
}

export const formatDate = (iso: string) => {
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("ko-KR", { timeZone: "Asia/Seoul", year: "numeric", month: "long", day: "numeric" });
};

/** ISO 시각을 서울 기준 날짜(YYYY-MM-DD)로 바꾼다. 날짜만 있는 값은 그대로 둔다. */
export const seoulDay = (iso: string) => {
  if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) return iso;
  const d = new Date(iso);
  return Number.isNaN(d.getTime()) ? iso : d.toLocaleDateString("sv-SE", { timeZone: "Asia/Seoul" });
};

/** 여러 날짜 중 가장 이른 날과 늦은 날(서울 기준) */
export function dayRange(isos: string[]): { from: string; to: string } {
  const days = isos.map(seoulDay).sort();
  return { from: days[0], to: days[days.length - 1] };
}

const parts = (day: string) => day.split("-").map(Number) as [number, number, number];

/** "2026년 10월 23일부터 26일까지"처럼 같은 해, 같은 달이면 앞부분을 줄인다. */
export function formatDayRange({ from, to }: { from: string; to: string }): string {
  const [y1, m1, d1] = parts(from), [y2, m2, d2] = parts(to);
  const head = `${y1}년 ${m1}월 ${d1}일`;
  if (from === to) return head;
  const tail = y1 !== y2 ? `${y2}년 ${m2}월 ${d2}일` : m1 !== m2 ? `${m2}월 ${d2}일` : `${d2}일`;
  return `${head}부터 ${tail}까지`;
}

/** "2026년 10월"처럼 기간의 달을 짧게 쓴다. 여러 달에 걸치면 "2026년 10월부터 11월". */
export function formatMonthSpan({ from, to }: { from: string; to: string }): string {
  const [y1, m1] = parts(from), [y2, m2] = parts(to);
  if (y1 === y2 && m1 === m2) return `${y1}년 ${m1}월`;
  return `${y1}년 ${m1}월부터 ${y1 === y2 ? "" : `${y2}년 `}${m2}월`;
}

/** "2026-10-25"를 "2026년 10월 25일"로 */
export const formatDay = (day: string) => { const [y, m, d] = parts(seoulDay(day)); return `${y}년 ${m}월 ${d}일`; };
