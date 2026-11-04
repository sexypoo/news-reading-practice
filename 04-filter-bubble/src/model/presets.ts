import type { ModelParams } from "./types";

export type PresetId = "rabbit" | "audit";

export interface Preset {
  id: PresetId;
  name: string;
  /** 이름 아래 작게 붙이는 별칭 */
  nickname: string;
  summary: string;
  params: ModelParams;
}

/*
 * 두 프리셋은 연구 사이의 논쟁을 양 끝으로 옮긴 것이다. 실제 유튜브 수치가 아니다.
 * 각 값이 어떤 연구에 기대는지는 research.ts에 있다.
 */
export const PRESETS: Record<PresetId, Preset> = {
  rabbit: {
    id: "rabbit",
    name: "강한 가정",
    nickname: "토끼굴 가설",
    summary: "클릭을 크게 반영하고 잊지 않으며, 더 극단·더 자극적인 쪽으로 끌어당기고, 탐색 칸이 없다고 가정합니다.",
    params: { learnRate: 2, retain: 1, neighborPull: 0.45, arousalWeight: 1.5, exploreSlots: 0 },
  },
  audit: {
    id: "audit",
    name: "약한 가정",
    nickname: "감사 연구 쪽",
    summary: "시청 기록을 반영하지만 시간이 지나면 잊고, 극단 쪽 당김은 작으며, 피드 일부는 개인화와 무관하게 채운다고 가정합니다.",
    params: { learnRate: 1, retain: 0.9, neighborPull: 0.05, arousalWeight: 0.5, exploreSlots: 2 },
  },
};

export const DEFAULT_PRESET: PresetId = "rabbit";
