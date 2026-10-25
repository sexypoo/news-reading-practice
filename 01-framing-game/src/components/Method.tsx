import { COLLECTED_AT, OUTLET_DATA, ROUNDS, SIDE_NAME, leanSide } from "../data";

const SOURCE_SHORT: Record<string, string> = { "underscore-lit": "문헌·웹 문서 분류", "underscore-expert": "전문가 설문 분류" };

/** 분류 기준과 데이터 출처를 그대로 공개하는 화면. */
export function Method() {
  const count = (side: "L" | "R") => ROUNDS.reduce((n, r) => n + r.pair[side].frames.length, 0);
  const techCount = (side: "L" | "R") => ROUNDS.reduce((n, r) => n + new Set(r.pair[side].frames.map(f => f.tech)).size, 0);
  return (
    <section className="method" aria-labelledby="m-title">
      <div className="intro-text">
        <h2 id="m-title">분류 기준과 데이터</h2>
        <p className="muted">이 게임의 '정답'은 기사 제목의 성향이 아니라 <b>그 제목을 낸 매체가 어느 쪽으로 분류되는가</b>입니다. 그 분류를 어디서 가져왔는지, 얼마나 믿을 만한지 그대로 밝힙니다.</p>
      </div>

      <div className="panel draft" role="note">
        <b>분류 기준 검토 중 (draft)</b>
        <p>아래 언론사 성향 값은 공개된 출처에서 옮긴 초안입니다. 제작자가 기준을 확정하기 전까지 바뀔 수 있습니다.</p>
      </div>

      <div className="panel">
        <h3>계산 방법</h3>
        <p>{OUTLET_DATA.method}</p>
        <div className="table-scroll" tabIndex={0} role="region" aria-label="언론사 성향 표 (가로로 스크롤)">
        <table className="otable">
          <caption className="sr-only">언론사별 성향 값과 출처</caption>
          <thead><tr><th scope="col">언론사</th><th scope="col">종류</th><th scope="col">출처별 분류</th><th scope="col">값</th><th scope="col">게임 속 이름</th></tr></thead>
          <tbody>
            {OUTLET_DATA.outlets.map(o => {
              const side = leanSide(o.id);
              return (
                <tr key={o.id}>
                  <th scope="row">{o.name}</th>
                  <td>{o.type}</td>
                  <td>{o.leanSource.length ? o.leanSource.map(src => <div key={src}>{SOURCE_SHORT[src.split(":")[0]] ?? src.split(":")[0]}: <b>{src.split(":")[1]?.trim()}</b></div>) : "출처 없음 (보고서에 언급되지 않음)"}</td>
                  <td className="num">{o.lean ?? "—"}</td>
                  <td>{side ? <span className={`chip ${side}`}>{SIDE_NAME[side]} 성향 분류</span> : <span className="chip C">분류 없음 (참고용)</span>}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
        </div>
        <h4>출처</h4>
        <ul className="sources">
          {OUTLET_DATA.sources.map(s => (
            <li key={s.id}><b>{s.id}</b> — {s.label}. {s.detail} <a href={s.url} target="_blank" rel="noopener noreferrer">{s.citation} ↗</a></li>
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
          <li>문제마다 진보 성향 매체 1개와 보수 성향 매체 1개의 제목을 짝지었습니다. 성향 분류가 없는 연합뉴스는 '같은 사건, 다른 제목'에만 참고용으로 나옵니다.</li>
          <li>공정성 점검: 문제 짝에 표시한 단서 단어는 진보 쪽 {count("L")}개, 보수 쪽 {count("R")}개입니다. 문제마다 쓰인 기법 종류를 더하면 진보 {techCount("L")}, 보수 {techCount("R")}입니다. 어느 한쪽 제목에만 프레임이 많아 보이지 않도록 맞췄습니다.</li>
          <li>사건 요약, 형광펜 위치, 기법 이름, 해설은 제작자가 쓴 것입니다.</li>
        </ul>
        <p className="small muted">문제를 추가하는 방법은 저장소의 <code>docs/ADDING_QUESTIONS.md</code>에 있습니다.</p>
      </div>
    </section>
  );
}
