import { useEffect, useRef, useState } from "react";
import { OUTLETS, REPORT_RANGE, ROUNDS } from "../data";
import { TECHNIQUES } from "../data/techniques";
import { decodeResult } from "../lib/share";
import { shuffle } from "../lib/shuffle";
import { store } from "../lib/storage";
import { formatDate, formatDayRange, formatMonthSpan } from "../lib/text";
import { usePainted } from "../lib/usePainted";
import type { Mode, Round, RoundResult, Side } from "../types";
import { Marked } from "./HeadlineCard";
import { Lean } from "./Lean";
import { RoundView } from "./RoundView";
import { Summary } from "./Summary";

export interface DeckItem { round: Round; order: [Side, Side] }

// 문제 순서와 A/B 자리를 매번 새로 섞는다. 진보 제목이 늘 A에 오면 위치로 맞힐 수 있기 때문이다.
const makeDeck = (rounds: Round[]): DeckItem[] =>
  shuffle(rounds).map(round => ({ round, order: Math.random() < 0.5 ? ["L", "R"] : ["R", "L"] }));

const MODES: Record<Mode, { name: string; start: string; desc: string }> = {
  quick: { name: "빠른 판정", start: "빠른 판정으로 시작", desc: "두 제목을 보고 어느 쪽이 진보, 어느 쪽이 보수로 분류된 매체의 것인지 고릅니다. 한 문제에 30초 정도 걸려요." },
  deep: { name: "단서 찾기", start: "단서 찾기로 시작", desc: "판단의 근거가 된 단어를 직접 눌러 표시한 뒤 고릅니다. 내가 찾은 단서와 해설을 단어 단위로 비교해요." },
};

// 첫 화면에 크게 보여 줄 예시 문제(쉬움 난이도의 첫 문제)
const SAMPLE = ROUNDS.find(r => r.difficulty === 1) ?? ROUNDS[0];

export function Game({ onOpen }: { onOpen: (view: "techniques" | "method") => void }) {
  const [stage, setStage] = useState<"intro" | "play" | "summary">("intro");
  const [mode, setMode] = useState<Mode>("quick");
  const [deck, setDeck] = useState<DeckItem[]>([]);
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [shared] = useState(() => decodeResult(window.location.hash));
  const samplePainted = usePainted(stage === "intro", 500);
  const [askQuit, setAskQuit] = useState(false);
  const quitRef = useRef<HTMLParagraphElement>(null);
  const quitBtnRef = useRef<HTMLButtonElement>(null);
  // 확인 문장이 나타나면 그쪽으로 초점을 옮긴다.
  useEffect(() => { if (askQuit) quitRef.current?.focus(); }, [askQuit]);
  const cancelQuit = () => { setAskQuit(false); requestAnimationFrame(() => quitBtnRef.current?.focus()); };

  const start = (m: Mode, rounds: Round[] = ROUNDS) => {
    setMode(m); setDeck(makeDeck(rounds)); setIdx(0); setResults([]); setStage("play"); setAskQuit(false);
    if (window.location.hash.startsWith("#result")) history.replaceState(null, "", window.location.pathname);
    window.scrollTo({ top: 0 });
  };

  const next = () => {
    if (idx + 1 < deck.length) { setIdx(idx + 1); window.scrollTo({ top: 0 }); return; }
    const score = results.filter(r => r.correct).length;
    const key = `framing-game:best:${mode}`;
    if (deck.length === ROUNDS.length && score > Number(store.get(key) ?? -1)) store.set(key, String(score));
    setStage("summary");
    window.scrollTo({ top: 0 });
  };

  if (stage === "play") {
    const item = deck[idx];
    const right = results.filter(r => r?.correct).length;
    const done = results.filter(Boolean).length;
    return (
      <RoundView
        key={`${item.round.id}-${idx}`}
        round={item.round} order={item.order} mode={mode} index={idx} total={deck.length}
        answered={results[idx]}
        onAnswer={r => setResults(rs => { const c = rs.slice(); c[idx] = r; return c; })}
        onNext={next}
        side={
          <div className="progress">
            <p className="name-sub" aria-live="polite">{done}문제 중 {right}문제 맞힘</p>
            <ol className="steps" aria-label="문제별 결과">
              {deck.map((d, k) => {
                const r = results[k];
                const state = r ? (r.correct ? "맞힘" : "틀림") : k === idx ? "지금 문제" : "남음";
                return <li key={d.round.id} className={r ? (r.correct ? "ok" : "no") : k === idx ? "now" : ""} aria-label={`${k + 1}번 ${state}`} />;
              })}
            </ol>
            <button type="button" className="text-btn" onClick={() => onOpen("techniques")}>기법 사전</button>
            {!askQuit ? (
              <button ref={quitBtnRef} type="button" className="text-btn" onClick={() => setAskQuit(true)}>처음으로</button>
            ) : (
              <div className="confirm" role="group" aria-labelledby="quit-q">
                <p id="quit-q" ref={quitRef} tabIndex={-1}>지금까지 푼 기록을 버리고 처음 화면으로 갈까요?</p>
                <div className="confirm-actions">
                  <button type="button" className="text-btn strong" onClick={() => { setAskQuit(false); setStage("intro"); window.scrollTo({ top: 0 }); }}>기록 버리고 처음으로</button>
                  <button type="button" className="text-btn" onClick={cancelQuit}>계속 풀기</button>
                </div>
              </div>
            )}
          </div>
        }
      />
    );
  }

  if (stage === "summary") {
    return <Summary deck={deck} results={results} mode={mode}
      onRestart={() => start(mode)}
      onRetryWrong={() => start(mode, deck.filter((_, k) => !results[k]?.correct).map(d => d.round))}
      onSwitchMode={() => start(mode === "quick" ? "deep" : "quick")}
      onOpen={onOpen} />;
  }

  return (
    <>
      {shared && (
        <section className="row first" aria-labelledby="shared-title" role="status">
          <p className="name" id="shared-title">친구가 보낸 결과</p>
          <div className="body">
            <p className="lead">
              {MODES[shared.mode].name}에서 <b>{shared.total}문제 중 {shared.correct}개</b>를 맞혔어요
              {shared.clueRate != null && <>, 단서 단어는 {shared.clueRate}%를 찾았어요</>}.
              {shared.weak.length > 0 && <> 어려워한 기법은 {shared.weak.filter(t => t in TECHNIQUES).map(t => TECHNIQUES[t].name).join(", ")}입니다.</>}
              {" "}같은 문제로 도전해 보세요.
            </p>
          </div>
        </section>
      )}

      <section className={`row ${shared ? "" : "first"}`} aria-labelledby="hero-title">
        <div className="name">
          <p id="hero-title">프레이밍 게임</p>
          <p className="name-sub">{formatMonthSpan(REPORT_RANGE)} 보도 기준</p>
        </div>
        <div className="body">
          <p className="lead">
            같은 날 같은 사건을 다룬 실제 헤드라인 두 개를 보고, 어느 쪽이 진보, 어느 쪽이 보수로 분류된 매체의 제목인지 맞혀 보세요.
            정답을 고르면 판단의 단서가 된 단어에 형광펜이 칠해집니다. 아래는 그 예시입니다.
          </p>
          <div className="pair hero-pair">
            {(["L", "R"] as Side[]).map(s => {
              const h = SAMPLE.pair[s];
              return (
                <div key={s}>
                  <p className="headline hero"><Marked title={h.title} frames={h.frames} painted={samplePainted} /></p>
                  <p className="source"><Lean outlet={h.outlet} /><span>{OUTLETS[h.outlet]?.name}</span><span>{formatDate(h.date)}</span></p>
                </div>
              );
            })}
          </div>
          <p className="lesson">두 제목 모두 같은 통계에서 나온 사실입니다. <span className="dim">어떤 숫자를 제목에 올리느냐가 독자가 내리는 결론을 바꿉니다.</span></p>
          <div className="actions">
            <button type="button" className="btn primary" onClick={() => start("quick")}>{MODES.quick.start}</button>
            <button type="button" className="btn quiet" onClick={() => start("deep")}>{MODES.deep.start}</button>
          </div>
        </div>
      </section>

      <section className="row" aria-labelledby="how-title">
        <p className="name" id="how-title">두 가지 방법</p>
        <div className="body">
          <ul className="list">
            {(Object.keys(MODES) as Mode[]).map(m => {
              const best = store.get(`framing-game:best:${m}`);
              return (
                <li key={m}>
                  <b>{MODES[m].name}</b>
                  <span>{MODES[m].desc}{best != null && <> 내 최고 기록은 {ROUNDS.length}문제 중 {best}개입니다.</>}</span>
                </li>
              );
            })}
            <li>
              <b>문제</b>
              <span>
                모두 {ROUNDS.length}문제이고 {formatDayRange(REPORT_RANGE)}의 실제 보도입니다. 맞히는 것보다 왜 헷갈렸는지가 중요해요.
                실제 뉴스는 진보 매체가 진보 정부를 비판하기도 하고, 보수 매체가 건조하게 쓰기도 합니다.
              </span>
            </li>
            <li>
              <b>분류 기준</b>
              <span>
                언론사 성향은 출처가 있는 값만 씁니다(2021–22년 조사 기준).{" "}
                <button type="button" className="text-btn inline" onClick={() => onOpen("method")}>분류 기준과 데이터 출처 보기</button>
              </span>
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}
