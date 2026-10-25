import { LEAN_IS_DRAFT, LEAN_SOURCE_BY_ID, LEAN_SOURCES, OUTLETS, PLATFORMS } from "../lib/data";
import { DraftBadge, LeanChip } from "./ui";

const ORIGIN_TEXT = { aggregator: "혼합(성향 계산 제외)", unrated: "분류 불가", unclear: "출처 불명" } as const;

export function About() {
  return (
    <div className="stack" style={{ gap: 24 }}>
      <section className="prose" aria-labelledby="h-about">
        <span className="label">방법과 데이터</span>
        <h2 id="h-about">성향 값은 어디서 왔나요?</h2>
        <p>
          언론사의 정치 성향은 근거 없이 매기지 않았어요. 조사해 보니 한국 언론사 전체를 하나의 점수로 잰 공개 자료는 없었고, 쓸 수 있는 근거는 두 가지였어요.
        </p>
        <ul>
          <li>
            <b>방송 7곳</b>: 한국갤럽 2024년 2분기 조사에서 그 채널을 즐겨 보는 사람들의 성향 구성비. (진보% − 보수%)가 +10%p 이상이면 진보 쪽, −10%p 이하면 보수 쪽, 그 사이면 중도(이용자 성향이 고름)로 정했어요. 매체의 보도 내용이 아니라 <b>시청자의 성향</b>이라는 점에 주의하세요.
          </li>
          <li>
            <b>신문</b>: 빅카인즈 이슈리포트(2022)의 진보·보수 분류(문헌 분류, 전문가 10명 설문 분류). 두 분류가 다르면 표에 적었고, 방송은 더 최신인 갤럽 자료를 우선했어요.
          </li>
        </ul>
        <p>
          두 자료 모두 <b>방향</b>(진보 쪽/보수 쪽)만 알려 주고 ‘약간’, ‘매우’ 같은 <b>세기</b>는 알려 주지 않아요. 그래서 성향 값은 진보 쪽 −2, 중도 0, 보수 쪽 +2 세 가지만 써요. 식단 위치 −2는 ‘근거 있는 출처가 모두 진보 쪽’이라는 뜻이지 ‘아주 진보적인 매체’라는 뜻이 아니에요. 근거를 찾지 못한 언론사는 <b>성향 미분류</b>로 두고 계산에서 뺐어요. 성향은 시기에 따라 바뀌므로 기준 연도(2022, 2024)를 함께 봐 주세요.
        </p>
        {LEAN_IS_DRAFT ? (
          <p className="notice" role="note">
            <DraftBadge />
            <span>값을 어떤 기준으로 확정할지 아직 검토 중이에요. 초안이라는 점을 감안해 경향으로만 읽어 주세요.</span>
          </p>
        ) : (
          <p className="notice" role="note">
            <b>기준 확정</b>
            <span>2026년 10월 25일에 위 규칙(갤럽 ±10%p, 빅카인즈 범주, 방향만)으로 확정했어요. 성향은 시기에 따라 바뀌므로 새 조사가 나오면 다시 반영해요.</span>
          </p>
        )}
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
                <th scope="col">방향(값)</th>
                <th scope="col">근거</th>
                <th scope="col">상태</th>
              </tr>
            </thead>
            <tbody>
              {OUTLETS.map((o) => (
                <tr key={o.id}>
                  <th scope="row" style={{ color: "var(--ink)", fontSize: 13.5 }}>
                    {o.name}
                  </th>
                  <td style={{ whiteSpace: "nowrap" }}>{o.type}</td>
                  <td style={{ whiteSpace: "nowrap" }}>
                    <LeanChip lean={o.lean} unknownLabel="미분류" />
                    {o.lean !== null && <span className="muted" style={{ fontFamily: "var(--mono)", fontSize: 12, marginLeft: 6 }}>({o.lean > 0 ? `+${o.lean}` : o.lean})</span>}
                  </td>
                  <td className="small">
                    {o.leanSource.length ? o.leanSource.map((id) => LEAN_SOURCE_BY_ID[id]?.short ?? id).join(", ") : <span className="muted">확인된 근거 없음</span>}
                    {o.leanNote && <div className="muted" style={{ fontSize: 12 }}>{o.leanNote}</div>}
                  </td>
                  <td className="small" style={{ whiteSpace: "nowrap" }}>{o.status === "draft" ? "초안" : "확정"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="panel section" aria-labelledby="h-refs">
        <h3 id="h-refs">참고 자료</h3>
        {LEAN_SOURCES.length ? (
          <ol className="small" style={{ margin: 0, paddingLeft: 20, display: "grid", gap: 10 }}>
            {LEAN_SOURCES.map((s) => (
              <li key={s.id}>
                <b>{s.short}</b> — {s.citation}
                {s.url && (
                  <>
                    {" "}
                    <a href={s.url} target="_blank" rel="noreferrer">
                      원문
                    </a>
                  </>
                )}
                <div className="muted">측정 방법: {s.method}</div>
              </li>
            ))}
          </ol>
        ) : (
          <p className="muted small">아직 확인된 자료가 없어요.</p>
        )}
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
