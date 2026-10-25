import { useState } from "react";
import { ROUNDS } from "../data";
import { TECHNIQUES } from "../data/techniques";
import { decodeResult } from "../lib/share";
import { shuffle } from "../lib/shuffle";
import { store } from "../lib/storage";
import type { Mode, Round, RoundResult, Side } from "../types";
import { RoundView } from "./RoundView";
import { Summary } from "./Summary";

export interface DeckItem { round: Round; order: [Side, Side] }

// 문제 순서와 A/B 자리를 매번 새로 섞는다. 진보 제목이 늘 A에 오면 위치로 맞힐 수 있기 때문이다.
const makeDeck = (rounds: Round[]): DeckItem[] =>
  shuffle(rounds).map(round => ({ round, order: Math.random() < 0.5 ? ["L", "R"] : ["R", "L"] }));

const MODES: Record<Mode, { name: string; desc: string }> = {
  quick: { name: "빠른 판정", desc: "두 제목을 보고 어느 쪽이 진보·보수 성향 매체의 것인지 고릅니다. 한 문제에 30초 정도." },
  deep: { name: "단서 찾기", desc: "판단의 근거가 된 단어를 직접 눌러 표시한 뒤 고릅니다. 내가 찾은 단서와 해설을 단어 단위로 비교해요." },
};

export function Game({ onOpen }: { onOpen: (view: "techniques" | "method") => void }) {
  const [stage, setStage] = useState<"intro" | "play" | "summary">("intro");
  const [mode, setMode] = useState<Mode>("quick");
  const [deck, setDeck] = useState<DeckItem[]>([]);
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<RoundResult[]>([]);
  const [shared] = useState(() => decodeResult(window.location.hash));

  const start = (m: Mode, rounds: Round[] = ROUNDS) => {
    setMode(m); setDeck(makeDeck(rounds)); setIdx(0); setResults([]); setStage("play");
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
    return (
      <div className="game">
        <RoundView
          key={`${item.round.id}-${idx}`}
          round={item.round} order={item.order} mode={mode} index={idx} total={deck.length}
          answered={results[idx]}
          onAnswer={r => setResults(rs => { const c = rs.slice(); c[idx] = r; return c; })}
          onNext={next}
        />
        <aside className="panel scorebox" aria-label="진행 상황">
          <span className="label">점수</span>
          <div className="big">{results.filter(r => r?.correct).length}<small> / {deck.length}</small></div>
          <ol className="dots" aria-label="문제별 결과">
            {deck.map((d, k) => {
              const r = results[k];
              const state = r ? (r.correct ? "맞힘" : "틀림") : k === idx ? "지금 문제" : "남음";
              return <li key={d.round.id} className={`${r ? (r.correct ? "ok" : "no") : ""} ${k === idx ? "now" : ""}`} aria-label={`${k + 1}번 ${state}`} />;
            })}
          </ol>
          <span className="label">이런 단어를 살펴보세요</span>
          <ul className="hints">
            <li><b>숫자</b> 어떤 숫자를 앞세웠나</li>
            <li><b>동사</b> 의식했다 · 고려했다 · 우려했다</li>
            <li><b>딱지</b> ○○의 변호사 · ○○파</li>
            <li><b>따옴표</b> 누구의 말을 올렸나</li>
          </ul>
          <button type="button" className="linkish" onClick={() => onOpen("techniques")}>기법 사전 보기</button>
          <button type="button" className="linkish" onClick={() => { if (confirm("지금까지 푼 기록을 버리고 처음 화면으로 갈까요?")) setStage("intro"); }}>처음으로</button>
        </aside>
      </div>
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
    <div className="intro">
      {shared && (
        <div className="panel shared" role="status">
          <span className="label">친구가 보낸 결과</span>
          <p><b>{MODES[shared.mode].name}</b> 모드에서 <b>{shared.total}문제 중 {shared.correct}개</b>를 맞혔어요
            {shared.clueRate != null && <>, 단서 단어는 {shared.clueRate}%를 찾았어요</>}.
            {shared.weak.length > 0 && <> 어려워한 기법: {shared.weak.filter(t => t in TECHNIQUES).map(t => TECHNIQUES[t].name).join(", ")}.</>}
          </p>
          <p>같은 문제로 도전해 보세요.</p>
        </div>
      )}
      <div className="intro-text">
        <h2>이 제목은 어느 쪽 매체가 썼을까?</h2>
        <p>
          같은 날 같은 사건을 다룬 <b>실제 헤드라인</b> 두 개를 언론사 이름을 가리고 보여 드립니다.
          하나는 진보 성향, 하나는 보수 성향으로 분류된 매체의 제목이에요. 정답을 고르면 판단의 단서가 된 단어에
          형광펜이 칠해지고, 어떤 프레이밍 기법인지와 같은 사건을 다룬 다른 제목들이 나옵니다.
        </p>
        <p className="muted">
          맞히는 것보다 중요한 건 <b>왜 헷갈렸는지</b>예요. 실제 뉴스는 진보 매체가 진보 정부를 비판하기도 하고, 보수 매체가
          건조하게 쓰기도 합니다. 문제 {ROUNDS.length}개, 모두 2026년 10월 23~26일 보도입니다.
        </p>
      </div>
      <div className="modes">
        {(Object.keys(MODES) as Mode[]).map(m => {
          const best = store.get(`framing-game:best:${m}`);
          return (
            <button key={m} type="button" className="mode" onClick={() => start(m)}>
              <span className="mode-name">{MODES[m].name} 시작 →</span>
              <span className="mode-desc">{MODES[m].desc}</span>
              {best != null && <span className="label">내 최고 기록 {best} / {ROUNDS.length}</span>}
            </button>
          );
        })}
      </div>
      <p className="muted small">
        언론사 성향 분류는 출처가 있는 값만 쓰며 아직 <b>검토 중(draft)</b>입니다.{" "}
        <button type="button" className="linkish" onClick={() => onOpen("method")}>분류 기준과 데이터 출처 보기</button>
      </p>
    </div>
  );
}
