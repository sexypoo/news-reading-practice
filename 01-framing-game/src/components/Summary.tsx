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
  // 공유가 안 되면 링크를 화면에 보여 준다. 주소창은 건드리지 않는다(새로고침하면 남의 결과처럼 보이므로).
  const [fallbackUrl, setFallbackUrl] = useState<string | null>(null);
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
    setShareMsg(res === "copied" ? "결과 링크를 클립보드에 복사했어요." : res === "shared" ? "공유했어요." : "공유하지 못했어요. 아래 링크를 직접 복사해 주세요.");
    setFallbackUrl(res === "failed" ? url : null);
  };

  return (
    <>
      <section className="row first summary" aria-labelledby="sum-title">
        <p className="name">결과</p>
        <div className="body">
          <p className="name-sub">{mode === "quick" ? "빠른 판정" : "단서 찾기"}</p>
          <p className="big-num" aria-hidden="true">{correct}<span> / {total}</span></p>
          <h2 id="sum-title" className="topic">{total}문제 중 {correct}개를 맞혔어요.</h2>
          <p className="lead">{message}</p>
          <dl className="stats">
            <div><dt>어려움 문제</dt><dd>{hard.length}문제 중 {hardCorrect}개</dd></div>
            {clueRate != null && <div><dt>단서 찾은 비율</dt><dd>{clueRate}%</dd></div>}
            {clueRate != null && <div><dt>해설과 다르게 고른 단어</dt><dd>{clueExtra}개</dd></div>}
          </dl>
          <div className="actions">
            <button type="button" className="btn primary" onClick={onRestart}>다시 하기</button>
            {correct < total && <button type="button" className="btn quiet" onClick={onRetryWrong}>틀린 문제만 다시</button>}
            <button type="button" className="btn quiet" onClick={onSwitchMode}>{mode === "quick" ? "단서 찾기로 하기" : "빠른 판정으로 하기"}</button>
            <button type="button" className="btn quiet" onClick={share}>결과 공유</button>
          </div>
          <p className="note" role="status" aria-live="polite">{shareMsg}</p>
          {fallbackUrl && (
            <p className="share-link">
              <label htmlFor="share-url">결과 링크</label>
              <input id="share-url" type="text" readOnly value={fallbackUrl} onFocus={e => e.currentTarget.select()} />
            </p>
          )}
          <p className="note">다시 하기는 문제 순서와 A, B 자리를 새로 섞습니다.{total < ROUNDS.length && " 틀린 문제만 다시 푼 결과는 최고 기록에 반영하지 않아요."}</p>
        </div>
      </section>

      <section className="row" aria-labelledby="tech-title">
        <p className="name" id="tech-title">기법별로 보면</p>
        <div className="body">
          <p className="note">
            {mode === "deep"
              ? "칸 하나가 그 기법이 쓰인 제목 하나입니다. 진한 칸은 단서를 하나라도 찾은 제목입니다."
              : "칸 하나가 그 기법이 쓰인 제목 하나입니다. 진한 칸은 내가 틀린 문제의 제목입니다."}
          </p>
          <ul className="list techs">
            {stats.map(([t, st]) => {
              const dark = mode === "deep" ? st.found : st.inWrong;
              return (
                <li key={t}>
                  <button type="button" className="text-btn strong" onClick={() => onOpen("techniques")}>{TECHNIQUES[t].name}</button>
                  <span className="tech-row">
                    <span className="cells" aria-hidden="true">
                      {Array.from({ length: st.seen }, (_, k) => <i key={k} className={k < dark ? "on" : undefined} />)}
                    </span>
                    <span className="num">{mode === "deep" ? `${st.seen}개 중 ${st.found}개 찾음` : `${st.seen}개${st.inWrong ? `, 틀린 문제 ${st.inWrong}개` : ""}`}</span>
                  </span>
                </li>
              );
            })}
          </ul>
          {weak.length > 0 && (
            <div className="next-look">
              <h3 className="subhead">다음에 더 살펴볼 기법</h3>
              <ul className="list">
                {weak.map(t => <li key={t}><b>{TECHNIQUES[t].name}</b><span>{TECHNIQUES[t].ask}</span></li>)}
              </ul>
            </div>
          )}
        </div>
      </section>

      <section className="row" aria-labelledby="recap-title">
        <p className="name" id="recap-title">문제별 다시 보기</p>
        <div className="body">
          <ol className="list recap">
            {deck.map((d, k) => (
              <li key={d.round.id}>
                <span className={`result ${results[k]?.correct ? "ok" : "no"}`}>{results[k]?.correct ? "맞힘" : "틀림"}</span>
                <span className="recap-body">
                  <b>{d.round.topic}</b>
                  <span className="recap-links">
                    {(["L", "R"] as const).map(s => (
                      <a key={s} href={d.round.pair[s].url} target="_blank" rel="noopener noreferrer">{OUTLETS[d.round.pair[s].outlet]?.name} 원문</a>
                    ))}
                  </span>
                </span>
              </li>
            ))}
          </ol>
        </div>
      </section>
    </>
  );
}
