import { OUTLETS, ROUNDS, SIDE_NAME, leanSide } from "../data";
import { TECHNIQUES } from "../data/techniques";
import type { TechId } from "../types";

/** 기법 사전: 정의와 함께, 문제 세트에 실제로 나온 예시를 모두 보여 준다. */
export function Glossary() {
  const examples = new Map<TechId, { text: string; title: string; outlet: string }[]>();
  for (const r of ROUNDS) for (const h of [r.pair.L, r.pair.R, ...r.others]) for (const f of h.frames) {
    const list = examples.get(f.tech) ?? [];
    list.push({ text: f.text, title: h.title, outlet: h.outlet });
    examples.set(f.tech, list);
  }
  return (
    <section className="glossary" aria-labelledby="g-title">
      <div className="intro-text">
        <h2 id="g-title">프레이밍 기법 사전</h2>
        <p className="muted">헤드라인은 짧아서 단어 하나가 큰 일을 합니다. 아래 기법 이름과 형광펜 위치는 제작자의 해석이에요. 다르게 읽힌다면 그것도 좋은 토론거리입니다.</p>
      </div>
      <div className="gcards">
        {(Object.keys(TECHNIQUES) as TechId[]).map(t => {
          const ex = examples.get(t) ?? [];
          const bySide = { L: ex.filter(e => leanSide(e.outlet) === "L").length, R: ex.filter(e => leanSide(e.outlet) === "R").length };
          return (
            <article key={t} className="panel gcard" id={`tech-${t}`}>
              <h3>{TECHNIQUES[t].name}</h3>
              <p>{TECHNIQUES[t].short}</p>
              <p className="muted">{TECHNIQUES[t].effect}</p>
              <p className="ask">스스로 물어보기: {TECHNIQUES[t].ask}</p>
              {ex.length > 0 && (
                <>
                  <span className="label block">이 게임에 나온 예 · 진보 {bySide.L} · 보수 {bySide.R} · 분류 없음 {ex.length - bySide.L - bySide.R}</span>
                  <ul className="examples">
                    {ex.map((e, k) => {
                      const side = leanSide(e.outlet);
                      return (
                        <li key={k}>
                          <mark>{e.text}</mark>
                          <span className="small muted"> — {OUTLETS[e.outlet]?.name}{side ? ` (${SIDE_NAME[side]} 성향 분류)` : ""}</span>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </article>
          );
        })}
      </div>
    </section>
  );
}
