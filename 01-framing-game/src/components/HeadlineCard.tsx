import { OUTLETS, SIDE_NAME, leanSide } from "../data";
import { TECHNIQUES } from "../data/techniques";
import { highlight, tokenize, formatDate } from "../lib/text";
import type { Headline, Mode } from "../types";

interface Props {
  headline: Headline;
  label: "A" | "B";
  mode: Mode;
  revealed: boolean;
  selected: Set<number>;
  onToggle: (i: number) => void;
}

/** 문제 속 헤드라인 한 개. 공개 전에는 언론사를 가리고, 공개 후에는 프레임 단어에 형광펜을 칠한다. */
export function HeadlineCard({ headline: h, label, mode, revealed, selected, onToggle }: Props) {
  const side = leanSide(h.outlet);
  const { parts } = tokenize(h.title, h.frames);

  return (
    <article className={`hcard ${revealed && side ? `side-${side}` : ""}`} aria-label={`제목 ${label}`}>
      <div className="hcard-top">
        <span className="hlabel" aria-hidden="true">{label}</span>
        {revealed ? (
          <span className="outlet">
            {side && <span className={`chip ${side}`}>{SIDE_NAME[side]} 성향 분류</span>}
            <b>{OUTLETS[h.outlet]?.name}</b> · {formatDate(h.date)}
          </span>
        ) : (
          <span className="masked">○○○○ · 언론사 이름 가림</span>
        )}
      </div>

      <p className="headline">
        {mode === "deep"
          ? parts.map((p, k) => typeof p === "string" ? <span key={k}>{p}</span> : (
              revealed ? <TokenResult key={k} text={p.text} isFrame={!!p.tech} picked={selected.has(p.i)} />
                : <button key={k} type="button" className="tok" aria-pressed={selected.has(p.i)} onClick={() => onToggle(p.i)}>{p.text}</button>
            ))
          : revealed
            ? highlight(h.title, h.frames).map((s, k) => s.tech ? <mark key={k}>{s.text}</mark> : <span key={k}>{s.text}</span>)
            : h.title}
      </p>

      {revealed && (
        <>
          <ClueList headline={h} />
          <a className="source" href={h.url} target="_blank" rel="noopener noreferrer">원문 보기<span className="sr-only"> ({OUTLETS[h.outlet]?.name}, 새 창)</span> ↗</a>
        </>
      )}
    </article>
  );
}

function TokenResult({ text, isFrame, picked }: { text: string; isFrame: boolean; picked: boolean }) {
  if (isFrame && picked) return <mark className="tok-hit" title="찾은 단서">{text}<span className="sr-only"> (찾은 단서)</span></mark>;
  if (isFrame) return <mark className="tok-miss" title="놓친 단서">{text}<span className="sr-only"> (놓친 단서)</span></mark>;
  if (picked) return <span className="tok-extra" title="단서로 보지 않은 단어">{text}<span className="sr-only"> (해설에서는 단서로 보지 않은 단어)</span></span>;
  return <span>{text}</span>;
}

export function ClueList({ headline: h }: { headline: Headline }) {
  if (!h.frames.length) return <p className="clue-none">평가가 담긴 단어 없이 사실(무엇이, 얼마나)만 전하는 제목입니다.</p>;
  return (
    <ul className="clues">
      {h.frames.map((f, k) => (
        <li key={k}>
          <details>
            <summary><mark>{f.text}</mark> <span className="tech">{TECHNIQUES[f.tech].name}</span></summary>
            <p>{TECHNIQUES[f.tech].short} {TECHNIQUES[f.tech].effect}</p>
            <p className="ask">스스로 물어보기: {TECHNIQUES[f.tech].ask}</p>
          </details>
        </li>
      ))}
    </ul>
  );
}

/** 같은 사건의 다른 헤드라인(공개 후에만 보임). */
export function OtherHeadline({ headline: h }: { headline: Headline }) {
  const side = leanSide(h.outlet);
  return (
    <li className={`other ${side ? `side-${side}` : "side-none"}`}>
      <span className="outlet">
        {side ? <span className={`chip ${side}`}>{SIDE_NAME[side]} 성향 분류</span> : <span className="chip C">{OUTLETS[h.outlet]?.lean === 0 ? "중도 분류" : "성향 분류 없음"}</span>}
        <b>{OUTLETS[h.outlet]?.name}</b> · {formatDate(h.date)}
      </span>
      <p className="t">{highlight(h.title, h.frames).map((s, k) => s.tech ? <mark key={k} title={TECHNIQUES[s.tech].name}>{s.text}</mark> : <span key={k}>{s.text}</span>)}</p>
      {(h.frames.length > 0 || h.note) && (
        <p className="o">
          {[...new Set(h.frames.map(f => TECHNIQUES[f.tech].name))].join(" · ")}
          {h.note && <>{h.frames.length > 0 && " — "}{h.note}</>}
        </p>
      )}
      <a className="source" href={h.url} target="_blank" rel="noopener noreferrer">원문<span className="sr-only"> ({OUTLETS[h.outlet]?.name}, 새 창)</span> ↗</a>
    </li>
  );
}
