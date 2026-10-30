import { LEAN_IS_DRAFT, LEAN_SOURCE_BY_ID, LEAN_SOURCES, OUTLETS, OUTLETS_FILE, PLATFORMS } from "../lib/data";
import { DraftBadge, LeanChip } from "./ui";

const ORIGIN_TEXT = { aggregator: "혼합(성향 계산 제외)", unrated: "분류 불가", unclear: "출처 불명" } as const;
const SOURCE_SHORT: Record<string, string> = {
  "bigkinds-expert": "빅카인즈 전문가 설문",
  "bigkinds-lit": "빅카인즈 문헌 분류",
};
const shortName = (id: string) => SOURCE_SHORT[id] ?? (/^gallup-(\d{4})q(\d)$/.exec(id) ? id.replace(/^gallup-(\d{4})q(\d)$/, "한국갤럽 $1년 $2분기") : id);

export function About() {
  const rated = OUTLETS.filter((o) => o.lean !== null).length;
  return (
    <div className="stack" style={{ gap: 24 }}>
      <section className="prose" aria-labelledby="h-about">
        <span className="label">방법과 데이터</span>
        <h2 id="h-about">성향 값은 어디서 왔나요?</h2>
        <p>
          언론사의 정치 성향은 근거 없이 매기지 않았어요. 한국 언론사 전체를 하나의 점수로 잰 공개 자료는 없어서, 매체 유형마다 대표 출처 하나를 정해 쓰고 출처끼리 평균하지 않아요. 이 기준은 같은 포트폴리오의 세 앱(프레이밍 게임, 보도 비교, 뉴스 식단)이 함께 써요.
        </p>
        <ul>
          <li>
            <b>방송</b>: 한국갤럽 「한국인이 즐겨보는 뉴스 채널」 최신 차수(2025년 4분기). 그 채널을 가장 즐겨 보는 사람들의 (보수% − 진보%)에서 전체 응답자의 같은 값(+3%p)을 뺀 차이가 +10%p 초과면 보수, −10%p 미만이면 진보, 그 사이면 중도예요. 방송사의 논조가 아니라 <b>시청자 구성</b>이라는 점에 주의하세요.
          </li>
          <li>
            <b>신문·통신·인터넷</b>: 빅카인즈 × 언더스코어 이슈 리포트(2021.11–2022.3)의 전문가 설문 분류. 거기 없는 매체만 같은 보고서의 문헌 분류로 채워요. 보고서가 중도 목록을 밝히지 않아서, 목록에 없는 매체는 중도가 아니라 <b>분류 없음</b>이에요.
          </li>
        </ul>
        <p>
          두 자료 모두 <b>방향</b>만 알려 주고 ‘약간’, ‘매우’ 같은 세기는 알려 주지 않아요. 그래서 값은 진보 −1, 중도 0, 보수 +1 세 가지와 분류 없음만 써요. 식단 위치 −1은 ‘근거 있는 언론사가 모두 진보’라는 뜻이지 ‘아주 진보적인 매체’라는 뜻이 아니에요. 지금 {OUTLETS.length}곳 중 {rated}곳에 값이 있어요.
        </p>
        {LEAN_IS_DRAFT ? (
          <p className="notice" role="note">
            <DraftBadge />
            <span>값을 어떤 기준으로 확정할지 아직 검토 중이에요. 초안이라는 점을 감안해 경향으로만 읽어 주세요.</span>
          </p>
        ) : (
          <p className="notice" role="note">
            <b>기준 확정</b>
            <span>2026년 10월 30일에 세 앱 공통 기준으로 확정했어요(데이터 갱신 {OUTLETS_FILE.updatedAt}). 갤럽 새 차수가 나오면 다시 반영해요.</span>
          </p>
        )}
        <h3>한계</h3>
        <ul>
          {OUTLETS_FILE.caveats.map((c) => (
            <li key={c}>{c}</li>
          ))}
        </ul>
        <p>
          정치 유튜브 채널, 팟캐스트, 커뮤니티는 믿을 만한 성향 측정 자료가 부족해서 <b>분류 불가</b> 또는 <b>출처 불명</b>으로 두었어요. 대신 유튜브·팟캐스트는 원하면 ‘내 느낌’을 적을 수 있고, 이 값은 근거 기반 위치와 섞지 않고 따로 보여 줘요.
        </p>
      </section>

      <section className="panel section" aria-labelledby="h-outlets">
        <h3 id="h-outlets">언론사 성향 표</h3>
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
                  <th scope="row" style={{ color: "var(--ink)", fontSize: 13.5, whiteSpace: "nowrap" }}>
                    {o.name}
                  </th>
                  <td style={{ whiteSpace: "nowrap" }}>{o.type}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <LeanChip lean={o.lean} />
                    {o.lean !== null && <span className="muted" style={{ fontFamily: "var(--mono)", fontSize: 12, marginLeft: 6 }}>({o.lean > 0 ? `+${o.lean}` : o.lean})</span>}
                  </td>
                  <td className="small">
                    {o.leanSource ? (
                      <>
                        <b>{shortName(o.leanSource)}</b>
                        {LEAN_SOURCE_BY_ID[o.leanSource] && <span className="muted"> · {LEAN_SOURCE_BY_ID[o.leanSource].period.split(" (")[0].split(",")[0]}</span>}
                      </>
                    ) : (
                      <span className="muted">확인된 근거 없음</span>
                    )}
                    <div className="muted" style={{ fontSize: 12 }}>{o.leanDetail}</div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel section" aria-labelledby="h-refs">
        <h3 id="h-refs">참고 자료</h3>
        <ol className="small" style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 12 }}>
          {LEAN_SOURCES.map((s) => (
            <li key={s.id}>
              <b>{shortName(s.id) === s.id ? s.citation : shortName(s.id)}</b>
              {shortName(s.id) !== s.id && <> — {s.citation}</>}
              {s.url && (
                <>
                  {" "}
                  <a href={s.url} target="_blank" rel="noreferrer">
                    원문
                  </a>
                </>
              )}
              <div className="muted">조사 시점: {s.period} · 적용: {s.appliesTo}</div>
              <div className="muted">환산: {s.conversion}</div>
              {s.checked && <div className="muted">확인: {s.checked}</div>}
            </li>
          ))}
        </ol>
      </section>

      <section className="panel section" aria-labelledby="h-platforms">
        <h3 id="h-platforms">언론사가 아닌 경로</h3>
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
                  <th scope="row" style={{ color: "var(--ink)", fontSize: 13.5 }}>
                    {p.name}
                  </th>
                  <td>{ORIGIN_TEXT[p.origin]}</td>
                  <td className="small muted">{p.examples}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="prose" aria-labelledby="h-privacy">
        <h3 id="h-privacy">개인정보</h3>
        <ul>
          <li>응답은 서버로 보내지 않아요. 모든 계산은 이 브라우저 안의 자바스크립트로 해요.</li>
          <li>이어서 하기 편하도록 응답을 이 브라우저의 저장소(localStorage)에만 남겨요. 첫 화면의 ‘내 응답 지우기’로 언제든 지울 수 있어요.</li>
          <li>분석 도구, 광고, 외부 폰트 요청이 없어요. 폰트도 사이트에 함께 들어 있어요.</li>
          <li>공유 링크를 만들 때만 응답이 주소(# 뒤)에 담겨요. 링크를 누구에게 보낼지는 직접 정해요.</li>
        </ul>
      </section>
    </div>
  );
}
