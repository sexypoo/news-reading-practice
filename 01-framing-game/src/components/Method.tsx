import { COLLECTED_AT, LEAN_NAME, OUTLET_DATA, OUTLETS, ROUNDS, SOURCES, leanSide } from "../data";
import type { Outlet } from "../types";

// 이 게임에 실제로 나오는 매체만 표에 먼저 보여 준다.
const USED = [...new Set(ROUNDS.flatMap(r => [r.pair.L, r.pair.R, ...r.others].map(h => h.outlet)))];

function LeanChip({ o }: { o: Outlet }) {
  const side = leanSide(o.id);
  return <span className={`chip ${side ?? "C"}`}>{LEAN_NAME(o.lean)}</span>;
}

function OutletRow({ o }: { o: Outlet }) {
  const src = o.leanSource ? SOURCES[o.leanSource] : null;
  return (
    <tr>
      <th scope="row">{o.name}</th>
      <td>{o.type}</td>
      <td><LeanChip o={o} /></td>
      <td>{src ? <>{src.id}<br /><span className="muted">{src.period}</span></> : "—"}</td>
      <td>{o.leanDetail}</td>
    </tr>
  );
}

function OutletTable({ outlets, caption }: { outlets: Outlet[]; caption: string }) {
  return (
    <div className="table-scroll" tabIndex={0} role="region" aria-label={`${caption} (가로로 스크롤)`}>
      <table className="otable">
        <caption className="sr-only">{caption}</caption>
        <thead><tr><th scope="col">언론사</th><th scope="col">종류</th><th scope="col">분류</th><th scope="col">출처 · 조사 시점</th><th scope="col">근거</th></tr></thead>
        <tbody>{outlets.map(o => <OutletRow key={o.id} o={o} />)}</tbody>
      </table>
    </div>
  );
}

/** 분류 기준과 데이터 출처를 그대로 공개하는 화면. */
export function Method() {
  const count = (side: "L" | "R") => ROUNDS.reduce((n, r) => n + r.pair[side].frames.length, 0);
  const techCount = (side: "L" | "R") => ROUNDS.reduce((n, r) => n + new Set(r.pair[side].frames.map(f => f.tech)).size, 0);
  const used = USED.map(id => OUTLETS[id]).filter(Boolean);
  const rest = OUTLET_DATA.outlets.filter(o => !USED.includes(o.id));
  return (
    <section className="method" aria-labelledby="m-title">
      <div className="intro-text">
        <h2 id="m-title">분류 기준과 데이터</h2>
        <p className="muted">이 게임의 '정답'은 기사 제목의 성향이 아니라 <b>그 제목을 낸 매체가 어느 쪽으로 분류되는가</b>입니다. 그 분류를 어디서 가져왔는지, 얼마나 믿을 만한지 그대로 밝힙니다.</p>
      </div>

      <div className="panel">
        <h3>분류 방법</h3>
        <p>{OUTLET_DATA.method}</p>
        <p className="small muted" style={{ marginTop: 8 }}>
          프레임 랩의 다른 도구와 같은 공통 기준입니다(기준 갱신 {OUTLET_DATA.updatedAt}). 값은 방향만 나타내며 '얼마나' 진보·보수인지는 표시하지 않습니다.
          게임의 문제 짝에는 진보·보수로 분류된 매체만 쓰고, 중도나 분류 없음 매체는 '같은 사건, 다른 제목'에 참고용으로만 보여 줍니다.
        </p>

        <h4>이 게임에 나오는 매체</h4>
        <OutletTable outlets={used} caption="이 게임에 나오는 언론사의 성향 분류와 출처" />
        {rest.length > 0 && (
          <details className="more">
            <summary>공통 기준의 나머지 매체 {rest.length}곳 보기</summary>
            <OutletTable outlets={rest} caption="공통 기준의 나머지 언론사" />
          </details>
        )}

        <h4>출처</h4>
        <ul className="sources">
          {OUTLET_DATA.sources.map(s => (
            <li key={s.id}>
              <b>{s.id}</b> · {s.appliesTo} · 조사 시점 {s.period}<br />
              <a href={s.url} target="_blank" rel="noopener noreferrer">{s.citation} ↗</a><br />
              <span className="muted">환산: {s.conversion}</span>
              {s.list && <><br /><span className="muted">{s.list}</span></>}
            </li>
          ))}
        </ul>

        <h4>한계</h4>
        <ul className="sources">{OUTLET_DATA.caveats.map((c, k) => <li key={k}>{c}</li>)}</ul>
      </div>

      <div className="panel">
        <h3>헤드라인 데이터</h3>
        <ul className="sources">
          <li>모든 제목은 각 언론사 공식 RSS에서 {COLLECTED_AT}에 수집한 <b>실제 헤드라인</b>입니다. 제목, 언론사, 날짜, 원문 링크만 저장하고 기사 본문은 저장하지 않습니다.</li>
          <li>수집한 제목은 스크립트로 원문 페이지의 제목과 한 글자씩 대조해 확인했습니다.</li>
          <li>문제마다 진보로 분류된 매체 1개와 보수로 분류된 매체 1개의 제목을 짝지었습니다. 분류 없는 연합뉴스는 '같은 사건, 다른 제목'에만 참고용으로 나옵니다.</li>
          <li>공정성 점검: 문제 짝에 표시한 단서 단어는 진보 쪽 {count("L")}개, 보수 쪽 {count("R")}개입니다. 문제마다 쓰인 기법 종류를 더하면 진보 {techCount("L")}, 보수 {techCount("R")}입니다. 어느 한쪽 제목에만 프레임이 많아 보이지 않도록 맞췄습니다.</li>
          <li>사건 요약, 형광펜 위치, 기법 이름, 해설은 제작자가 쓴 것입니다.</li>
        </ul>
        <p className="small muted">문제를 추가하는 방법은 저장소의 <code>docs/ADDING_QUESTIONS.md</code>에 있습니다.</p>
      </div>
    </section>
  );
}
