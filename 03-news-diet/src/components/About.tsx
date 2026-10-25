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
          언론사의 정치 성향은 근거 없이 매기지 않았어요. 아래 표의 값은 모두 공개된 연구·조사에서 가져왔고, 출처가 여러 개면 평균했어요. 근거를 찾지 못한 언론사는 <b>성향 미분류</b>로 두고 성향 계산에서 뺐어요.
        </p>
        {LEAN_IS_DRAFT && (
          <p className="notice" role="note">
            <DraftBadge />
            <span>값을 어떤 기준으로 확정할지 아직 검토 중이에요. 초안이라는 점을 감안해 경향으로만 읽어 주세요.</span>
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
                <th scope="col">성향(−2~+2)</th>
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
                  <td>{o.type}</td>
                  <td>
                    <LeanChip lean={o.lean} unknownLabel="미분류" />
                    {o.lean !== null && <span className="muted" style={{ fontFamily: "var(--mono)", fontSize: 12, marginLeft: 6 }}>{o.lean > 0 ? `+${o.lean}` : o.lean}</span>}
                  </td>
                  <td className="small">
                    {o.leanSource.length ? o.leanSource.map((id) => LEAN_SOURCE_BY_ID[id]?.short ?? id).join(", ") : <span className="muted">확인된 근거 없음</span>}
                    {o.leanNote && <div className="muted" style={{ fontSize: 12 }}>{o.leanNote}</div>}
                  </td>
                  <td className="small">{o.status === "draft" ? "초안" : "확정"}</td>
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
