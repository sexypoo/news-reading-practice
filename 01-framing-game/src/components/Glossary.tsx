import { OUTLETS, ROUNDS, leanSide } from "../data";
import { TECHNIQUES } from "../data/techniques";
import type { TechId } from "../types";
import { Lean } from "./Lean";

/** 기법 사전: 정의와 함께, 문제 세트에 실제로 나온 예시를 모두 보여 준다. */
export function Glossary() {
  const examples = new Map<TechId, { text: string; outlet: string }[]>();
  for (const r of ROUNDS) for (const h of [r.pair.L, r.pair.R, ...r.others]) for (const f of h.frames) {
    const list = examples.get(f.tech) ?? [];
    list.push({ text: f.text, outlet: h.outlet });
    examples.set(f.tech, list);
  }
  return (
    <>
      <section className="row first" aria-labelledby="g-title">
        <p className="name" id="g-title">기법 사전</p>
        <div className="body">
          <p className="lead">헤드라인은 짧아서 단어 하나가 큰 일을 합니다. 아래 기법 이름과 형광펜 위치는 제작자의 해석이에요. 다르게 읽힌다면 그것도 좋은 토론거리입니다.</p>
        </div>
      </section>
      {(Object.keys(TECHNIQUES) as TechId[]).map(t => {
        const ex = examples.get(t) ?? [];
        const l = ex.filter(e => leanSide(e.outlet) === "L").length;
        const r = ex.filter(e => leanSide(e.outlet) === "R").length;
        return (
          <section key={t} className="row tight" id={`tech-${t}`} aria-labelledby={`tech-${t}-name`}>
            <h2 className="name" id={`tech-${t}-name`}>{TECHNIQUES[t].name}</h2>
            <div className="body">
              <p className="def">{TECHNIQUES[t].short}</p>
              <p className="dim">{TECHNIQUES[t].effect}</p>
              <p className="ask">스스로 물어보기: {TECHNIQUES[t].ask}</p>
              {ex.length > 0 && (
                <>
                  <p className="note">이 게임에 나온 예 {ex.length}개, 진보 {l}개, 보수 {r}개, 분류 없음 {ex.length - l - r}개</p>
                  <ul className="list examples">
                    {ex.map((e, k) => (
                      <li key={k}>
                        <span className="painted"><mark className="hl is-static">{e.text}</mark></span>
                        <span className="source"><Lean outlet={e.outlet} /><span>{OUTLETS[e.outlet]?.name}</span></span>
                      </li>
                    ))}
                  </ul>
                </>
              )}
            </div>
          </section>
        );
      })}
    </>
  );
}
