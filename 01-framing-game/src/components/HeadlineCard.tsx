import { OUTLETS } from "../data";
import { TECHNIQUES } from "../data/techniques";
import { highlight, tokenize, formatDate } from "../lib/text";
import { usePainted } from "../lib/usePainted";
import type { Frame, Headline, Mode } from "../types";
import { Lean } from "./Lean";

/** 형광펜을 칠할 수 있는 제목 글자. painted가 되면 왼쪽부터 칠해진다. */
export function Marked({ title, frames, painted }: { title: string; frames: Frame[]; painted: boolean }) {
  return (
    <span className={painted ? "painted" : undefined}>
      {highlight(title, frames).map((s, k) => s.tech ? <mark key={k} className="hl">{s.text}</mark> : <span key={k}>{s.text}</span>)}
    </span>
  );
}

interface Props {
  headline: Headline;
  label: "A" | "B";
  mode: Mode;
  revealed: boolean;
  /** 두 번째 제목은 조금 늦게 칠한다 */
  delay?: number;
  selected: Set<number>;
  onToggle: (i: number) => void;
}

/** 문제 속 헤드라인 한 개. 공개 전에는 언론사를 가리고, 공개 후에는 프레임 단어에 형광펜을 칠한다. */
export function HeadlineCard({ headline: h, label, mode, revealed, delay = 0, selected, onToggle }: Props) {
  const painted = usePainted(revealed, delay);
  const { parts } = tokenize(h.title, h.frames);

  return (
    <article className="question" aria-label={`제목 ${label}`}>
      <p className="qlabel">제목 {label}</p>
      <p className={`headline ${mode === "deep" ? "is-deep" : ""}`}>
        {mode === "deep"
          ? parts.map((p, k) => typeof p === "string" ? <span key={k}>{p}</span> : (
              revealed ? <TokenResult key={k} text={p.text} isFrame={!!p.tech} picked={selected.has(p.i)} painted={painted} />
                : <button key={k} type="button" className="tok" aria-pressed={selected.has(p.i)} onClick={() => onToggle(p.i)}>{p.text}</button>
            ))
          : revealed ? <Marked title={h.title} frames={h.frames} painted={painted} /> : h.title}
      </p>
      <p className="source">
        {revealed ? (
          <>
            <Lean outlet={h.outlet} />
            <span>{OUTLETS[h.outlet]?.name}</span>
            <span>{formatDate(h.date)}</span>
            <a href={h.url} target="_blank" rel="noopener noreferrer">원문 보기<span className="sr-only"> ({OUTLETS[h.outlet]?.name}, 새 창)</span></a>
          </>
        ) : <span>언론사 이름을 가렸습니다</span>}
      </p>
      {revealed && <ClueList headline={h} />}
    </article>
  );
}

function TokenResult({ text, isFrame, picked, painted }: { text: string; isFrame: boolean; picked: boolean; painted: boolean }) {
  const cls = painted ? "painted" : undefined;
  if (isFrame && picked) return <span className={cls}><mark className="hl tok-hit">{text}</mark><span className="hit-mark" aria-hidden="true">✓</span><span className="sr-only"> (찾은 단서)</span></span>;
  if (isFrame) return <span className={cls}><mark className="hl tok-miss">{text}</mark><span className="sr-only"> (놓친 단서)</span></span>;
  if (picked) return <span className="tok-extra">{text}<span className="sr-only"> (해설에서는 단서로 보지 않은 단어)</span></span>;
  return <span>{text}</span>;
}

export function ClueList({ headline: h }: { headline: Headline }) {
  if (!h.frames.length) return <p className="clue-none">평가가 담긴 단어 없이 사실(무엇이, 얼마나)만 전하는 제목입니다.</p>;
  return (
    <ul className="clues">
      {h.frames.map((f, k) => (
        <li key={k}>
          <details>
            <summary><span className="clue-word">{f.text}</span><span className="clue-tech">{TECHNIQUES[f.tech].name}</span></summary>
            <div className="clue-body">
              <p>{TECHNIQUES[f.tech].short} {TECHNIQUES[f.tech].effect}</p>
              <p className="ask">스스로 물어보기: {TECHNIQUES[f.tech].ask}</p>
            </div>
          </details>
        </li>
      ))}
    </ul>
  );
}

/** 같은 사건의 다른 헤드라인(공개 후에만 보임). */
export function OtherHeadline({ headline: h, painted }: { headline: Headline; painted: boolean }) {
  const techs = [...new Set(h.frames.map(f => TECHNIQUES[f.tech].name))];
  return (
    <li className="other">
      <p className="source">
        <Lean outlet={h.outlet} />
        <span>{OUTLETS[h.outlet]?.name}</span>
        <span>{formatDate(h.date)}</span>
        <a href={h.url} target="_blank" rel="noopener noreferrer">원문<span className="sr-only"> ({OUTLETS[h.outlet]?.name}, 새 창)</span></a>
      </p>
      <p className="other-title"><Marked title={h.title} frames={h.frames} painted={painted} /></p>
      {(techs.length > 0 || h.note) && <p className="other-note">{[techs.join(", "), h.note].filter(Boolean).join(". ")}</p>}
    </li>
  );
}
