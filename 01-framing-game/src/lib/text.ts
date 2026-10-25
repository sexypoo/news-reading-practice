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
