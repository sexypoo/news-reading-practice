import type { Mode, TechId } from "../types";

/** 공유 링크에 담는 결과. 개인 정보 없이 점수와 기법 이름만 담는다. */
export interface SharedResult { mode: Mode; correct: number; total: number; clueRate?: number; weak: TechId[] }

export function encodeResult(r: SharedResult): string {
  const p = new URLSearchParams({ m: r.mode, s: `${r.correct}-${r.total}` });
  if (r.clueRate != null) p.set("c", String(r.clueRate));
  if (r.weak.length) p.set("w", r.weak.join(","));
  return `#result?${p}`;
}

export function decodeResult(hash: string): SharedResult | null {
  if (!hash.startsWith("#result?")) return null;
  const p = new URLSearchParams(hash.slice("#result?".length));
  const s = /^(\d+)-(\d+)$/.exec(p.get("s") ?? "");
  if (!s) return null;
  const correct = Number(s[1]), total = Number(s[2]);
  const mode = p.get("m");
  if (!(mode === "quick" || mode === "deep") || !Number.isInteger(correct) || !Number.isInteger(total) || total <= 0 || correct < 0 || correct > total) return null;
  const c = p.get("c");
  return {
    mode, correct, total,
    clueRate: c != null && Number.isFinite(Number(c)) ? Math.max(0, Math.min(100, Number(c))) : undefined,
    weak: (p.get("w") ?? "").split(",").filter(Boolean) as TechId[],
  };
}

/** 휴대폰에서는 공유 시트, 아니면 클립보드. 무엇을 했는지 돌려준다. */
export async function shareText(text: string, url: string): Promise<"shared" | "copied" | "failed"> {
  if (navigator.share) {
    try { await navigator.share({ title: "헤드라인 프레이밍 게임", text, url }); return "shared"; }
    catch (e) { if ((e as Error).name === "AbortError") return "failed"; }
  }
  try { await navigator.clipboard.writeText(`${text}\n${url}`); return "copied"; }
  catch { return "failed"; }
}
