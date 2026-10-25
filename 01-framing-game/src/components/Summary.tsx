import { useState } from "react";
import { OUTLETS, ROUNDS } from "../data";
import { TECHNIQUES } from "../data/techniques";
import { encodeResult, shareText } from "../lib/share";
import type { Mode, RoundResult, TechId } from "../types";
import type { DeckItem } from "./Game";

interface Props {
  deck: DeckItem[];
  results: RoundResult[];
  mode: Mode;
  onRestart: () => void;
  onRetryWrong: () => void;
  onSwitchMode: () => void;
  onOpen: (view: "techniques" | "method") => void;
}

export function Summary({ deck, results, mode, onRestart, onRetryWrong, onSwitchMode, onOpen }: Props) {
  const [shareMsg, setShareMsg] = useState("");
  const total = deck.length;
  const correct = results.filter(r => r?.correct).length;
  const hard = deck.map((d, k) => ({ d, r: results[k] })).filter(x => x.d.round.difficulty === 3);
  const hardCorrect = hard.filter(x => x.r?.correct).length;

  // 기법별 집계: 빠른 판정은 '틀린 문제에 나온 기법', 단서 찾기는 '기법별로 찾은 비율'
  const techStats = new Map<TechId, { seen: number; found: number; inWrong: number }>();
  deck.forEach((d, k) => {
    const r = results[k];
    for (const h of [d.round.pair.L, d.round.pair.R]) for (const tech of new Set(h.frames.map(f => f.tech))) {
      const s = techStats.get(tech) ?? { seen: 0, found: 0, inWrong: 0 };
      s.seen++;
      if (r && !r.correct) s.inWrong++;
      techStats.set(tech, s);
    }
    r?.clues?.foundTechs.forEach(t => { const s = techStats.get(t); if (s) s.found++; });
  });
  const stats = [...techStats.entries()].sort((a, b) => b[1].seen - a[1].seen);
  const clueHit = results.reduce((n, r) => n + (r?.clues?.hit ?? 0), 0);
  const clueTotal = results.reduce((n, r) => n + (r?.clues?.total ?? 0), 0);
  const clueExtra = results.reduce((n, r) => n + (r?.clues?.extra ?? 0), 0);
  const clueRate = clueTotal ? Math.round((clueHit / clueTotal) * 100) : undefined;
  const weak: TechId[] = mode === "deep"
    ? stats.filter(([, s]) => s.found / s.seen < 0.5).map(([t]) => t).slice(0, 3)
    : stats.filter(([, s]) => s.inWrong > 0).sort((a, b) => b[1].inWrong - a[1].inWrong).map(([t]) => t).slice(0, 3);

  const rate = correct / total;
  const message = rate >= 0.8
    ? "프레임 단어를 잘 잡아내고 있어요. 하지만 맞힌 문제도 '왜 그렇게 판단했는지' 해설과 비교해 보세요. 운이 좋았던 문제가 섞여 있을 수 있어요."
    : rate >= 0.5
      ? "절반 넘게 맞혔어요. 틀린 문제의 형광펜 단어를 다시 보면, 성향과 프레임이 늘 같은 방향은 아니라는 게 보일 거예요."
      : "실제 헤드라인은 생각보다 성향을 드러내지 않아요. 진보 매체가 진보 정부를 비판하고, 같은 은유를 양쪽이 함께 쓰기도 하니까요. 틀린 게 정상입니다.";

  const share = async () => {
    const url = `${window.location.origin}${window.location.pathname}${encodeResult({ mode, correct, total, clueRate, weak })}`;
    const text = `헤드라인 프레이밍 게임: 실제 헤드라인 ${total}개 중 ${correct}개를 맞혔어요${clueRate != null ? ` (단서 단어 ${clueRate}% 찾음)` : ""}.`;
    const res = await shareText(text, url);
    setShareMsg(res === "copied" ? "결과 링크를 클립보드에 복사했어요." : res === "shared" ? "공유했어요." : "공유하지 못했어요. 주소창의 링크를 직접 복사해 주세요.");
    if (res === "failed") history.replaceState(null, "", url);
  };

  return (
    <section className="panel summary" aria-labelledby="sum-title">
      <span className="label">결과 · {mode === "quick" ? "빠른 판정" : "단서 찾기"}</span>
      <h2 id="sum-title">{total}문제 중 {correct}개를 맞혔어요.</h2>
      <p className="muted">{message}</p>

      <div className="stats">
        <div className="stat"><span className="label">정답</span><span className="v">{correct}/{total}</span></div>
        <div className="stat"><span className="label">어려움 문제</span><span className="v">{hardCorrect}/{hard.length}</span></div>
        {clueRate != null && <div className="stat"><span className="label">단서 찾은 비율</span><span className="v">{clueRate}%</span></div>}
        {clueRate != null && <div className="stat"><span className="label">해설과 다른 선택</span><span className="v">{clueExtra}개</span></div>}
      </div>

      <h3>기법별로 보면</h3>
      <p className="muted small">
        {mode === "deep" ? "막대는 그 기법이 쓰인 제목 중 단서를 하나라도 찾은 비율입니다." : "막대는 그 기법이 쓰인 제목 수, 빨간 부분은 그중 내가 틀린 문제의 제목 수입니다."}
      </p>
      <ul className="techbars">
        {stats.map(([t, s]) => {
          const max = Math.max(...stats.map(([, x]) => x.seen));
          const w = mode === "deep" ? (s.found / s.seen) * 100 : (s.seen / max) * 100;
          const inner = mode === "deep" ? 100 : (s.inWrong / s.seen) * 100;
          return (
            <li key={t}>
              <button type="button" className="linkish tname" onClick={() => onOpen("techniques")}>{TECHNIQUES[t].name}</button>
              <span className="tbar" aria-hidden="true"><span style={{ width: `${w}%` }}><span style={{ width: `${inner}%` }} /></span></span>
              <span className="tval">{mode === "deep" ? `${s.found}/${s.seen} 찾음` : `${s.seen}번${s.inWrong ? ` · 틀린 문제 ${s.inWrong}` : ""}`}</span>
            </li>
          );
        })}
      </ul>
      {weak.length > 0 && (
        <div className="lesson">
          <span className="label">다음에 더 살펴볼 기법</span>
          {weak.map(t => <p key={t}><b>{TECHNIQUES[t].name}</b> — {TECHNIQUES[t].ask}</p>)}
        </div>
      )}

      <h3>문제별 다시 보기</h3>
      <ol className="recap">
        {deck.map((d, k) => (
          <li key={d.round.id} className={results[k]?.correct ? "ok" : "no"}>
            <span className="mark-icon" aria-label={results[k]?.correct ? "맞힘" : "틀림"}>{results[k]?.correct ? "✓" : "✗"}</span>
            <span><b>{d.round.topic}</b>
              <span className="recap-links">
                {(["L", "R"] as const).map(s => (
                  <a key={s} href={d.round.pair[s].url} target="_blank" rel="noopener noreferrer">{OUTLETS[d.round.pair[s].outlet]?.name} 원문 ↗</a>
                ))}
              </span>
            </span>
          </li>
        ))}
      </ol>

      <div className="row actions">
        <button type="button" className="btn" onClick={onRestart}>다시 하기 (순서 새로 섞기)</button>
        {correct < total && <button type="button" className="btn ghost" onClick={onRetryWrong}>틀린 문제만 다시</button>}
        <button type="button" className="btn ghost" onClick={onSwitchMode}>{mode === "quick" ? "단서 찾기 모드로" : "빠른 판정 모드로"}</button>
        <button type="button" className="btn ghost" onClick={share}>결과 공유</button>
      </div>
      <p className="small muted" role="status" aria-live="polite">{shareMsg}</p>
      {total < ROUNDS.length && <p className="small muted">틀린 문제만 다시 푼 결과는 최고 기록에 반영하지 않아요.</p>}
    </section>
  );
}
