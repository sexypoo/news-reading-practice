import { useEffect, useRef } from "react";
import { PLATFORM_BY_ID, SOURCES } from "../lib/data";
import { FREQ_HINT, FREQ_LABEL, SELF_NAME } from "../lib/score";
import { selfColor, sideText } from "../lib/lean";
import { STEPS } from "../lib/steps";
import type { Answers, DietSource, Freq, Lean, SelfLean } from "../lib/types";


const SELF_LEANS: SelfLean[] = [-2, -1, 0, 1, 2];
const LEANS: Lean[] = [-1, 0, 1];

interface Props {
  step: number;
  answers: Answers;
  onChange: (a: Answers) => void;
  onStep: (n: number) => void;
  onFinish: () => void;
}

export function Survey({ step, answers, onChange, onStep, onFinish }: Props) {
  const s = STEPS[step];
  const headRef = useRef<HTMLHeadingElement>(null);
  // 단계가 바뀌면 제목으로 초점을 옮겨 스크린리더가 새 질문을 읽게 한다.
  useEffect(() => {
    headRef.current?.focus();
    window.scrollTo({ top: 0 });
  }, [step]);

  const list = s.group ? SOURCES.filter((x) => x.group === s.group) : [];
  const setFreq = (id: string, f: Freq) => {
    const freq = { ...answers.freq, [id]: f };
    const selfRated = { ...answers.selfRated };
    if (!f) delete selfRated[id];
    onChange({ ...answers, freq, selfRated });
  };
  const setSelf = (id: string, v: string) => {
    const selfRated = { ...answers.selfRated };
    if (v === "") delete selfRated[id];
    else selfRated[id] = Number(v) as Lean;
    onChange({ ...answers, selfRated });
  };
  const chosen = Object.values(answers.freq).filter(Boolean).length;
  const last = step === STEPS.length - 1;

  return (
    <section className="row first" aria-labelledby="q-title">
      <p className="name">
        {STEPS.length}단계 중 {step + 1}단계
      </p>
      <div className="body">
        <div className="block" style={{ gap: 28 }}>
          <div className="progress" role="img" aria-label={`설문 진행: ${STEPS.length}단계 중 ${step + 1}단계`}>
            {STEPS.map((x, i) => (
              <span key={x.id} data-state={i < step ? "done" : i === step ? "now" : "todo"} />
            ))}
          </div>
          <h1 id="q-title" ref={headRef} tabIndex={-1} className="h2 question">
            {s.title}
          </h1>
          <p className="lead">{s.desc}</p>
        </div>

        {s.group ? (
          <div className="srclist">
            {list.map((src) => (
              <SourceRow key={src.id} src={src} answers={answers} onFreq={setFreq} onSelf={setSelf} />
            ))}
          </div>
        ) : (
          <div className="block">
            <fieldset className="scale">
              <legend>스스로 생각하는 정치 성향</legend>
              {SELF_LEANS.map((l) => (
                <label key={l}>
                  <input type="radio" name="self-pos" checked={answers.selfPosition === l} onChange={() => onChange({ ...answers, selfPosition: l })} />
                  <span>
                    <i style={{ background: selfColor(l) }} aria-hidden="true" />
                    {SELF_NAME[l]}
                  </span>
                </label>
              ))}
            </fieldset>
            <p>
              <button type="button" className="linkish" onClick={() => onChange({ ...answers, selfPosition: null })} aria-pressed={answers.selfPosition === null}>
                {answers.selfPosition === null ? "답하지 않음으로 두었어요" : "답하지 않을래요"}
              </button>
            </p>
          </div>
        )}

        <div className="block" style={{ gap: 16 }}>
          <div className="survey-nav">
            {last ? (
              <button type="button" className="btn primary" onClick={onFinish} disabled={!chosen}>
                결과 보기
              </button>
            ) : (
              <button type="button" className="btn primary" onClick={() => onStep(step + 1)}>
                다음
              </button>
            )}
            <button type="button" className="btn quiet" onClick={() => onStep(step - 1)} disabled={step === 0}>
              이전
            </button>
            {!last && chosen > 0 && (
              <button type="button" className="btn quiet" onClick={() => onStep(STEPS.length - 1)}>
                나머지 건너뛰기
              </button>
            )}
            <span className="count" aria-live="polite">
              고른 출처 {chosen}개
            </span>
          </div>
          {last && !chosen && <p className="small quiet">앞 단계에서 출처를 하나 이상 골라야 결과를 볼 수 있어요.</p>}
        </div>
      </div>
    </section>
  );
}

function SourceRow({ src, answers, onFreq, onSelf }: { src: DietSource; answers: Answers; onFreq: (id: string, f: Freq) => void; onSelf: (id: string, v: string) => void }) {
  const f = answers.freq[src.id] ?? 0;
  const example = PLATFORM_BY_ID[src.id]?.examples;
  const name = `freq-${src.id}`;
  return (
    <div className="src">
      <div className="name">
        <strong id={`${name}-label`}>{src.name}</strong>
        {example && <span>{example}</span>}
      </div>
      <fieldset className="choices" aria-labelledby={`${name}-label`}>
        <legend>{src.name} 이용 빈도</legend>
        {FREQ_LABEL.map((lbl, v) => (
          <label key={lbl} title={FREQ_HINT[v]}>
            <input type="radio" name={name} checked={f === v} onChange={() => onFreq(src.id, v as Freq)} aria-describedby={v ? `hint-${v}` : undefined} />
            <span>{lbl}</span>
          </label>
        ))}
      </fieldset>
      {src.selfRatable && f > 0 && (
        <div className="selfrate">
          <label htmlFor={`self-${src.id}`}>내 느낌에 이 출처는</label>
          <select id={`self-${src.id}`} value={answers.selfRated[src.id] ?? ""} onChange={(e) => onSelf(src.id, e.target.value)}>
            <option value="">잘 모르겠음 (계산 안 함)</option>
            {LEANS.map((l) => (
              <option key={l} value={l}>
                {sideText(l)}
              </option>
            ))}
          </select>
          <span>근거 자료가 아닌 내 느낌이라 따로 표시해요.</span>
        </div>
      )}
    </div>
  );
}

/** 빈도 설명(스크린리더용, 한 번만 렌더). */
export function FreqHints() {
  return (
    <div className="sr-only">
      {FREQ_HINT.map((h, i) => (i ? <span key={i} id={`hint-${i}`}>{h}</span> : null))}
    </div>
  );
}
