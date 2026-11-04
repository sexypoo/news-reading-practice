import { useEffect, useRef } from "react";
import { PLATFORM_BY_ID, SOURCES } from "../lib/data";
import { FREQ_HINT, FREQ_LABEL, SELF_NAME } from "../lib/score";
import type { Answers, DietSource, Freq, Group, Lean, SelfLean } from "../lib/types";
import { selfColor, sideText } from "./ui";

export interface Step {
  id: string;
  title: string;
  desc: string;
  group?: Group;
}

export const STEPS: Step[] = [
  { id: "portal", group: "포털", title: "포털에서 뉴스를 얼마나 보나요?", desc: "어느 언론사 기사인지 크게 신경 쓰지 않고 포털 화면에서 뉴스를 훑어보는 경우예요." },
  { id: "paper", group: "신문과 통신", title: "신문사와 통신사 기사는 얼마나 읽나요?", desc: "종이, 웹, 앱, 포털 어디서든 ‘이 언론사 기사’라고 알고 읽는 경우를 골라 주세요." },
  { id: "tv", group: "방송", title: "방송 뉴스는 얼마나 보나요?", desc: "TV, 웹, 앱, 클립 영상 어디서든 이 방송사 뉴스를 보는 빈도예요." },
  { id: "web", group: "인터넷 언론", title: "인터넷 언론은 얼마나 읽나요?", desc: "인터넷으로만 기사를 내는 언론사예요." },
  { id: "video", group: "유튜브와 팟캐스트", title: "유튜브, 팟캐스트, 라디오로는 얼마나 듣고 보나요?", desc: "채널마다 성향 근거 자료가 부족해 성향 계산에서는 빼요. 원하면 내 느낌을 따로 적을 수 있어요." },
  { id: "social", group: "커뮤니티와 SNS", title: "커뮤니티, SNS, 메신저로는 얼마나 접하나요?", desc: "원래 어느 매체 기사인지 확인하기 어려운 경로예요." },
  { id: "self", title: "나는 스스로를 어디쯤이라고 생각하나요?", desc: "결과를 보기 전에 먼저 답해 주세요. 결과를 본 뒤에 답하면 결과에 끌려가기 쉬워요." },
];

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
