import { SIDE_NAME, sideOf } from "./score";
import type { Lean, SelfLean } from "./types";

/** 자기 위치 5단계 표시 색. 진보 쪽 둘은 보라, 중도는 회색, 보수 쪽 둘은 황토(세기는 글자로만 구분). */
const SELF_VAR: Record<SelfLean, string> = { [-2]: "--lib", [-1]: "--lib", 0: "--mid", 1: "--con", 2: "--con" };
export const selfColor = (s: SelfLean) => `var(${SELF_VAR[s]})`;
export const leanClass = (lean: Lean | null): string => (lean === null ? "N" : sideOf(lean));

/** 언론사 성향 이름. 근거가 방향만 알려 주므로 '약간/매우' 같은 세기 없이 진보, 중도, 보수만 말한다. */
export const sideText = (lean: Lean) => SIDE_NAME[sideOf(lean)];
