export type Side = "L" | "R";

export type TechId =
  | "number" | "contrast" | "repeat" | "motive" | "evaluation" | "intensifier"
  | "angle" | "metaphor" | "label" | "quote" | "verb" | "causal";

export interface Frame { text: string; tech: TechId }

export interface Headline {
  outlet: string;
  title: string;
  date: string;
  url: string;
  frames: Frame[];
  note?: string;
}

export interface Round {
  id: string;
  topic: string;
  event: string;
  difficulty: 1 | 2 | 3;
  pair: Record<Side, Headline>;
  lesson: string;
  others: Headline[];
}

export interface Outlet {
  id: string;
  name: string;
  type: "신문" | "방송" | "통신" | "인터넷";
  lean: number | null;
  leanSource: string[];
  status: "draft" | "confirmed";
}

export type Mode = "quick" | "deep";

/** 한 문제를 푼 기록. deep 모드에서만 단서 찾기 점수가 붙는다. */
export interface RoundResult {
  roundId: string;
  correct: boolean;
  clues?: { hit: number; total: number; extra: number; foundTechs: TechId[]; missedTechs: TechId[] };
}
