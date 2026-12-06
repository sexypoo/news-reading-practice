import type { Lean } from "./model/types";

export const LEAN_NAME: Record<Lean, string> = { [-2]: "진보", [-1]: "중도진보", 0: "중도", 1: "중도보수", 2: "보수" };
/** tokens.css의 색 이름과 맞춘 클래스 접미사 */
export const LEAN_CLASS: Record<Lean, string> = { [-2]: "m2", [-1]: "m1", 0: "0", 1: "p1", 2: "p2" };
export const sideClass = (lean: number) => (lean < 0 ? "L" : lean > 0 ? "R" : "C");
export const pct = (x: number) => `${Math.round(x * 100)}%`;
