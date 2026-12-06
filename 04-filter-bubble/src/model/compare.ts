import { averageOneSide, partisanHotPicker, pickRandom } from "./policies";
import type { Policy } from "./policies";
import { PRESETS } from "./presets";
import type { PresetId } from "./presets";

/*
 * "가정 비교" 차트의 시뮬레이션 설정. 시드가 고정이라 결과가 늘 같으므로
 * 첫 화면에서 계산하지 않고 scripts/precompute-compare.ts로 compare-data.json에 미리 저장한다.
 * model.test.ts가 저장된 값과 지금 모델로 다시 계산한 값이 같은지 확인한다.
 */
export const COMPARE_CLICKS = 30;
export const COMPARE_USERS = 300;
/** 저장할 때 반올림하는 소수 자릿수 */
export const COMPARE_DIGITS = 4;

export type CompareId = "rp" | "rr" | "ap" | "ar";
type PolicyKind = "partisan" | "random";

export const COMPARE_SERIES: { id: CompareId; preset: PresetId; policy: PolicyKind }[] = [
  { id: "rp", preset: "rabbit", policy: "partisan" },
  { id: "rr", preset: "rabbit", policy: "random" },
  { id: "ap", preset: "audit", policy: "partisan" },
  { id: "ar", preset: "audit", policy: "random" },
];

/** 절반은 진보 쪽, 절반은 보수 쪽 시청자 */
const POLICY: Record<PolicyKind, (user: number) => Policy> = {
  partisan: (u) => partisanHotPicker(u % 2 ? 1 : -1),
  random: () => pickRandom,
};

const round = (x: number) => Math.round(x * 10 ** COMPARE_DIGITS) / 10 ** COMPARE_DIGITS;

export function computeCompare(): Record<CompareId, number[]> {
  const out = {} as Record<CompareId, number[]>;
  for (const s of COMPARE_SERIES) {
    out[s.id] = averageOneSide(PRESETS[s.preset].params, POLICY[s.policy], COMPARE_CLICKS, COMPARE_USERS).map(round);
  }
  return out;
}
