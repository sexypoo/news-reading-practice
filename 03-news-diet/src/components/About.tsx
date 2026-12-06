import { LEAN_IS_DRAFT, LEAN_SOURCE_BY_ID, LEAN_SOURCES, OUTLETS, OUTLETS_FILE, PLATFORMS } from "../lib/data";
import { DraftBadge, LeanChip } from "./ui";

const ORIGIN_TEXT = { aggregator: "혼합(성향 계산 제외)", unrated: "분류 불가", unclear: "출처 불명" } as const;
const SOURCE_SHORT: Record<string, string> = {
  "bigkinds-expert": "빅카인즈 전문가 설문",
  "bigkinds-lit": "빅카인즈 문헌 분류",
};
const shortName = (id: string) => SOURCE_SHORT[id] ?? (/^gallup-(\d{4})q(\d)$/.test(id) ? id.replace(/^gallup-(\d{4})q(\d)$/, "한국갤럽 $1년 $2분기") : id);
/** 출처 목록에 나오는 조사 시점에서 첫 기간만(괄호 앞, 쉼표 앞). */
const periodOf = (id: string) => LEAN_SOURCE_BY_ID[id]?.period.split(" (")[0].split(",")[0];

export function About() {
  const rated = OUTLETS.filter((o) => o.lean !== null).length;
  return (
    <>
      <section className="row first" aria-labelledby="h-about">
        <p className="name">방법과 데이터</p>
        <div className="body">
          <h1 id="h-about" className="display">
            성향 값은 어디서 왔나요?
          </h1>
          <div className="prose">
            <p className="lead" style={{ color: "var(--ink)" }}>
              언론사의 정치 성향은 근거 없이 매기지 않았어요. 한국 언론사 전체를 하나의 점수로 잰 공개 자료는 없어서, 매체 유형마다 대표 출처 하나를 정해 쓰고 출처끼리 평균하지 않아요.
            </p>
            <p className="quiet">이 기준은 같은 포트폴리오의 세 앱(프레이밍 게임, 보도 비교, 뉴스 식단)이 함께 써요.</p>
          </div>
          <ul className="list pairs">
            <li>
              <b>방송</b>
              <span>
                한국갤럽 「한국인이 즐겨보는 뉴스 채널」 최신 차수(2025년 4분기). 그 채널을 가장 즐겨 보는 사람들의 (보수% − 진보%)에서 전체 응답자의 같은 값(+3%p)을 뺀 차이가 +10%p 초과면 보수, −10%p 미만이면 진보, 그 사이면 중도예요. 방송사의 논조가 아니라 시청자 구성이라는 점에 주의하세요.
              </span>
            </li>
            <li>
              <b>신문, 통신, 인터넷</b>
              <span>
                빅카인즈 × 언더스코어 이슈 리포트(2021.11–2022.3)의 전문가 설문 분류. 거기 없는 매체만 같은 보고서의 문헌 분류로 채워요. 보고서가 중도 목록을 밝히지 않아서, 목록에 없는 매체는 중도가 아니라 분류 없음이에요.
              </span>
            </li>
          </ul>
          <div className="prose">
            <p>
              두 자료 모두 방향만 알려 주고 ‘약간’, ‘매우’ 같은 세기는 알려 주지 않아요. 그래서 값은 진보 −1, 중도 0, 보수 +1 세 가지와 분류 없음만 써요. 식단 위치 −1은 ‘근거 있는 언론사가 모두 진보’라는 뜻이지 ‘아주 진보적인 매체’라는 뜻이 아니에요. 지금 {OUTLETS.length}곳 중 {rated}곳에 값이 있어요.
            </p>
            {LEAN_IS_DRAFT ? (
              <p>
                <DraftBadge /> 값을 어떤 기준으로 확정할지 아직 검토 중이에요. 초안이라는 점을 감안해 경향으로만 읽어 주세요.
              </p>
            ) : (
              <p className="quiet">2026년 10월 30일에 세 앱 공통 기준으로 확정했어요(데이터 갱신 {OUTLETS_FILE.updatedAt}). 갤럽 새 차수가 나오면 다시 반영해요.</p>
            )}
          </div>
        </div>
      </section>

      <section className="row" aria-labelledby="h-limits">
        <h2 className="name" id="h-limits">
          한계
        </h2>
        <div className="body">
          <ul className="list">
            {OUTLETS_FILE.caveats.map((c) => (
              <li key={c} style={{ maxWidth: "40em" }}>
                {c}
              </li>
            ))}
            <li style={{ maxWidth: "40em" }}>
              정치 유튜브 채널, 팟캐스트, 커뮤니티는 믿을 만한 성향 측정 자료가 부족해서 분류 불가 또는 출처 불명으로 두었어요. 대신 유튜브와 팟캐스트는 원하면 ‘내 느낌’을 적을 수 있고, 이 값은 근거 기반 위치와 섞지 않고 따로 보여 줘요.
            </li>
          </ul>
        </div>
      </section>

      <section className="row" aria-labelledby="h-outlets">
        <h2 className="name" id="h-outlets">
          언론사 성향 표
        </h2>
        <div className="body">
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">언론사</th>
                  <th scope="col">종류</th>
                  <th scope="col">성향(값)</th>
                  <th scope="col">근거</th>
                </tr>
              </thead>
              <tbody>
                {OUTLETS.map((o) => (
                  <tr key={o.id}>
                    <th scope="row" style={{ whiteSpace: "nowrap" }}>
                      {o.name}
                    </th>
                    <td style={{ whiteSpace: "nowrap" }}>{o.type}</td>
                    <td style={{ whiteSpace: "nowrap" }}>
                      <LeanChip lean={o.lean} />
                      {o.lean !== null && (
                        <span className="quiet num" style={{ marginLeft: 6 }}>
                          ({o.lean > 0 ? `+${o.lean}` : o.lean < 0 ? `−${-o.lean}` : 0})
                        </span>
                      )}
                    </td>
                    <td>
                      {o.leanSource ? (
                        <>
                          {shortName(o.leanSource)}
                          {periodOf(o.leanSource) && <span className="quiet">, {periodOf(o.leanSource)}</span>}
                        </>
                      ) : (
                        <span className="quiet">확인된 근거 없음</span>
                      )}
                      <div className="detail">{o.leanDetail}</div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="row" aria-labelledby="h-refs">
        <h2 className="name" id="h-refs">
          참고 자료
        </h2>
        <div className="body">
          <ol className="list">
            {LEAN_SOURCES.map((s) => (
              <li key={s.id} style={{ display: "grid", gap: 6, maxWidth: "44em" }}>
                <b>{shortName(s.id) === s.id ? s.citation : shortName(s.id)}</b>
                {shortName(s.id) !== s.id && <p className="small">{s.citation}</p>}
                <p className="small quiet">
                  조사 시점 {s.period}, 적용 범위 {s.appliesTo}
                </p>
                <p className="small quiet">환산: {s.conversion}</p>
                {s.checked && <p className="small quiet">확인: {s.checked}</p>}
                {s.url && (
                  <p className="small">
                    <a href={s.url} target="_blank" rel="noreferrer">
                      원문 열기
                    </a>
                  </p>
                )}
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="row" aria-labelledby="h-platforms">
        <h2 className="name" id="h-platforms">
          언론사가 아닌 경로
        </h2>
        <div className="body">
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">경로</th>
                  <th scope="col">분류</th>
                  <th scope="col">예</th>
                </tr>
              </thead>
              <tbody>
                {PLATFORMS.map((p) => (
                  <tr key={p.id}>
                    <th scope="row">{p.name}</th>
                    <td style={{ whiteSpace: "nowrap" }}>{ORIGIN_TEXT[p.origin]}</td>
                    <td className="quiet">{p.examples}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <section className="row" aria-labelledby="h-privacy">
        <h2 className="name" id="h-privacy">
          개인정보
        </h2>
        <div className="body">
          <ul className="list">
            <li>응답은 서버로 보내지 않아요. 모든 계산은 이 브라우저 안의 자바스크립트로 해요.</li>
            <li>이어서 하기 편하도록 응답을 이 브라우저의 저장소(localStorage)에만 남겨요. 첫 화면의 ‘내 응답 지우기’로 언제든 지울 수 있어요.</li>
            <li>분석 도구, 광고, 외부 폰트 요청이 없어요. 폰트도 사이트에 함께 들어 있어요.</li>
            <li>공유 링크를 만들 때만 응답이 주소(# 뒤)에 담겨요. 링크를 누구에게 보낼지는 직접 정해요.</li>
          </ul>
        </div>
      </section>
    </>
  );
}
