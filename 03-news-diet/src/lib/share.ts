import type { Answers, Freq, Lean, SelfLean } from "./types";

/**
 * 공유 링크: 응답을 URL의 # 뒤(fragment)에 담는다. fragment는 브라우저가 서버로 보내지 않으므로
 * 링크를 연 사람의 브라우저에서만 다시 계산된다. 형식(v2, 직접 매긴 성향이 −1/0/+1로 바뀐 판):
 *   d=<id>.<빈도>~<id>.<빈도>  s=<id>.<직접 매긴 성향>~...  p=<자기 위치>
 */
const LEANS = new Set([-1, 0, 1]);
const SELF_LEANS = new Set([-2, -1, 0, 1, 2]);

export function encodeAnswers(a: Answers): string {
  const d = Object.entries(a.freq).filter(([, f]) => f > 0).map(([id, f]) => `${id}.${f}`).join("~");
  const s = Object.entries(a.selfRated).map(([id, l]) => `${id}.${l}`).join("~");
  const params = new URLSearchParams({ v: "2", d });
  if (s) params.set("s", s);
  if (a.selfPosition !== null) params.set("p", String(a.selfPosition));
  return params.toString();
}

/** 알 수 없는 id와 범위를 벗어난 값은 버린다. 해석할 게 없으면 null. */
export function decodeAnswers(hash: string, knownIds: Set<string>): Answers | null {
  const params = new URLSearchParams(hash.replace(/^#/, ""));
  if (params.get("v") !== "2") return null;
  const freq: Record<string, Freq> = {};
  const selfRated: Record<string, Lean> = {};
  for (const pair of (params.get("d") ?? "").split("~")) {
    const [id, raw] = pair.split(".");
    const f = Number(raw);
    if (knownIds.has(id) && [1, 2, 3].includes(f)) freq[id] = f as Freq;
  }
  for (const pair of (params.get("s") ?? "").split("~")) {
    const m = /^(.+)\.(-?\d)$/.exec(pair);
    if (m && knownIds.has(m[1]) && LEANS.has(Number(m[2]))) selfRated[m[1]] = Number(m[2]) as Lean;
  }
  const p = params.get("p");
  const selfPosition = p !== null && p !== "" && SELF_LEANS.has(Number(p)) ? (Number(p) as SelfLean) : null;
  if (!Object.keys(freq).length) return null;
  return { freq, selfRated, selfPosition };
}
