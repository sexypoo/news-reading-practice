import { OUTLETS } from "../data";

const CLASS = { "-1": "lib", "0": "mid", "1": "con" } as const;
const NAME = { "-1": "진보", "0": "중도", "1": "보수" } as const;

/** 성향 표시: 8px 동그라미 + 글자. 색만으로 구분하지 않는다. */
export function Lean({ outlet, suffix = "" }: { outlet: string; suffix?: string }) {
  const l = OUTLETS[outlet]?.lean;
  if (l == null) return <span className="lean none">분류 없음{suffix}</span>;
  return <span className={`lean ${CLASS[l]}`}>{NAME[l]}{suffix}</span>;
}
