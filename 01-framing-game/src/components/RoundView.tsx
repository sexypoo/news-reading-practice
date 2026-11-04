import { useEffect, useRef, useState, type ReactNode } from "react";
import { SIDE_NAME } from "../data";
import { usePainted } from "../lib/usePainted";
import { tokenize } from "../lib/text";
import type { Mode, Round, RoundResult, Side } from "../types";
import { HeadlineCard, OtherHeadline } from "./HeadlineCard";

interface Props {
  round: Round;
  /** order[0]이 A, order[1]이 B 자리에 놓인다. */
  order: [Side, Side];
  mode: Mode;
  index: number;
  total: number;
  onAnswer: (r: RoundResult) => void;
  onNext: () => void;
  answered: RoundResult | undefined;
  /** 왼쪽 좁은 칸에 함께 놓을 진행 정보 */
  side: ReactNode;
}

const DIFF = { 1: "쉬움", 2: "보통", 3: "어려움" } as const;

export function RoundView({ round, order, mode, index, total, onAnswer, onNext, answered, side }: Props) {
  const [picked, setPicked] = useState<Record<Side, Set<number>>>({ L: new Set(), R: new Set() });
  const verdictRef = useRef<HTMLHeadingElement>(null);
  const revealed = !!answered;
  const othersPainted = usePainted(revealed, 500);

  // 정답을 고르면 판정 문장으로 초점을 옮겨 화면낭독기가 바로 읽게 한다.
  useEffect(() => { if (revealed) verdictRef.current?.focus(); }, [revealed]);

  const toggle = (side: Side, i: number) => setPicked(p => {
    const s = new Set(p[side]);
    if (s.has(i)) s.delete(i); else s.add(i);
    return { ...p, [side]: s };
  });

  /** guessA: A 자리 제목이 어느 쪽 매체라고 골랐는지 */
  const answer = (guessA: Side) => {
    const correct = guessA === order[0];
    let clues: RoundResult["clues"];
    if (mode === "deep") {
      clues = { hit: 0, total: 0, extra: 0, foundTechs: [], missedTechs: [] };
      for (const side of ["L", "R"] as Side[]) {
        const h = round.pair[side];
        const { tokens } = tokenize(h.title, h.frames);
        for (const t of tokens) {
          const sel = picked[side].has(t.i);
          if (t.tech) { clues.total++; if (sel) clues.hit++; }
          else if (sel) clues.extra++;
        }
        // 기법 단위로도 기록: 한 제목에서 그 기법에 속한 단서를 하나라도 골랐으면 '찾음'
        for (const tech of new Set(h.frames.map(f => f.tech))) {
          const found = h.frames.filter(f => f.tech === tech).some(f => {
            const s = h.title.indexOf(f.text), e = s + f.text.length;
            return tokens.some(t => picked[side].has(t.i) && t.start < e && s < t.end);
          });
          (found ? clues.foundTechs : clues.missedTechs).push(tech);
        }
      }
    }
    onAnswer({ roundId: round.id, correct, clues });
  };

  const [a, b] = order;
  return (
    <section className="row round" aria-labelledby="round-title">
      <div className="name">
        <p>문제 {index + 1} / {total}</p>
        <p className="name-sub">난이도 {DIFF[round.difficulty]}</p>
        {side}
      </div>
      <div className="body">
        <h2 id="round-title" className="topic">{round.topic}</h2>
        <p className="lead">{round.event}</p>
        <p className="note">사건 요약은 제작자가 썼습니다.</p>

        {!revealed && (
          <p className="instruction">
            {mode === "deep"
              ? "두 제목에서 판단의 단서라고 생각하는 단어를 눌러 표시한 뒤, 어느 쪽 매체의 제목인지 골라 보세요. 단서가 없다고 생각하면 아무것도 누르지 않아도 됩니다."
              : "언론사 이름을 가린 두 제목입니다. 하나는 진보, 하나는 보수로 분류된 매체의 제목이에요."}
          </p>
        )}

        <div className="pair">
          <HeadlineCard headline={round.pair[a]} label="A" mode={mode} revealed={revealed} selected={picked[a]} onToggle={i => toggle(a, i)} />
          <HeadlineCard headline={round.pair[b]} label="B" mode={mode} revealed={revealed} delay={250} selected={picked[b]} onToggle={i => toggle(b, i)} />
        </div>

        {!revealed ? (
          <fieldset className="choices">
            <legend>어느 쪽이 어느 매체의 제목일까요?</legend>
            <button type="button" className="choice" onClick={() => answer("L")}>
              <span className="lean lib">A 진보</span><span className="lean con">B 보수</span>
            </button>
            <button type="button" className="choice" onClick={() => answer("R")}>
              <span className="lean con">A 보수</span><span className="lean lib">B 진보</span>
            </button>
          </fieldset>
        ) : (
          <div className="reveal">
            <h3 ref={verdictRef} tabIndex={-1} className={`verdict ${answered.correct ? "ok" : "no"}`} aria-live="polite">
              {answered.correct ? "맞혔어요." : `아쉬워요. A는 ${SIDE_NAME[a]}, B는 ${SIDE_NAME[b]}로 분류된 매체의 제목이에요.`}
            </h3>
            {answered.clues && (
              <div className="clue-score">
                <p>
                  해설의 단서 단어 {answered.clues.total}개 중 <b>{answered.clues.hit}개</b>를 찾았어요
                  {answered.clues.extra > 0 && <>, 해설과 다르게 고른 단어는 {answered.clues.extra}개</>}.
                </p>
                <p className="legend" aria-hidden="true">
                  <span><mark className="hl tok-hit is-static">찾은 단서</mark><span className="hit-mark">✓</span></span>
                  <span><mark className="hl tok-miss is-static">놓친 단서</mark></span>
                  <span className="tok-extra">해설과 다르게 고른 단어</span>
                </p>
              </div>
            )}
            <p className="lesson">{round.lesson}</p>
            {round.others.length > 0 && (
              <div className="others-wrap">
                <h3 className="subhead">같은 사건, 다른 제목</h3>
                <ul className="others">{round.others.map(h => <OtherHeadline key={h.url} headline={h} painted={othersPainted} />)}</ul>
              </div>
            )}
            <p className="note">형광펜과 기법 이름은 제작자의 해석입니다. 성향 분류는 기사가 아닌 매체 단위이며, 2021–22년 조사 기준입니다.</p>
            <div className="actions">
              <button type="button" className="btn primary" onClick={onNext}>{index + 1 < total ? "다음 문제" : "결과 보기"}</button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
