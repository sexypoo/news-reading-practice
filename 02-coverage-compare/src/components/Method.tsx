import type { EventsFile } from "../../pipeline/types.ts";
import { BLIND, SIDE_NAME, sideOf, type Outlet } from "../lib/coverage.ts";
import { fmtTime } from "../lib/format.ts";
import { Chip } from "./Bar.tsx";

export type LeanSource = { id: string; citation: string; url: string; scale: string; note: string; appliesTo: string };

export function Method({ data, outlets, sources }: { data: EventsFile; outlets: Outlet[]; sources: LeanSource[] }) {
  const byId = new Map(outlets.map(o => [o.id, o]));
  const srcIdx = new Map(sources.map((s, i) => [s.id, i + 1]));
  const draft = outlets.some(o => o.status === "draft");
  const pool = { L: 0, C: 0, R: 0, U: 0 };
  outlets.forEach(o => pool[sideOf(o.lean)]++);
  return (
    <section id="method" className="method" aria-labelledby="method-h">
      <span className="label">Method · 어떻게 만들었나</span>
      <h2 id="method-h">분류 방법, 블라인드스팟 기준, 한계</h2>

      <details open>
        <summary>언론사 성향은 어떻게 분류했나요?{draft && <span className="draft-tag">분류 기준 검토 중</span>}</summary>
        <div className="method-body">
          <p>성향 값은 −2(진보)부터 +2(보수)까지이며, 근거가 되는 외부 자료가 있는 값만 씁니다. 재는 대상이 다른 자료를 섞지 않도록 <b>매체 유형마다 대표 출처 하나</b>를 씁니다: 신문·통신·인터넷 매체는 빅카인즈 전문가 설문(매체의 논조, 2021–22년 조사), 방송은 한국갤럽 조사(그 채널을 즐겨 보는 <b>시청자</b>의 성향 구성, 2025년 4분기). 해외 평가(MBFC)는 참고로만 적고 값에는 반영하지 않습니다. −0.5 이하는 진보, +0.5 이상은 보수, 그 사이는 중도로 묶습니다. 대표 출처에 없는 매체는 <b>분류 없음</b>으로 두고 보도율 계산에서 뺍니다.</p>
          {draft && <p className="callout">아직 <b>초안(draft)</b>입니다. 아래 값은 출처의 수치를 옮긴 것이지만, 어떤 출처를 쓰고 어떻게 환산할지는 제작자가 검토 후 확정할 예정입니다.</p>}
          <div className="table-wrap">
            <table>
              <caption className="sr-only">언론사별 성향 값과 출처</caption>
              <thead><tr><th scope="col">매체</th><th scope="col">유형</th><th scope="col">값</th><th scope="col">구분</th><th scope="col">근거</th><th scope="col">상태</th></tr></thead>
              <tbody>
                {outlets.map(o => (
                  <tr key={o.id}>
                    <th scope="row">{o.name}</th>
                    <td>{o.type}</td>
                    <td className="num">{o.lean === null ? "–" : (o.lean > 0 ? "+" : "") + o.lean.toFixed(2)}</td>
                    <td><Chip side={sideOf(o.lean)}>{SIDE_NAME[sideOf(o.lean)]}</Chip></td>
                    <td className="small">
                      {o.leanSource.length ? o.leanSource.map(id => <a key={id} href={`#src-${id}`} className="srcref">[{srcIdx.get(id) ?? id}]</a>) : "근거 없음"}
                      {o.leanDetail && <span className="muted"> {o.leanDetail}</span>}
                    </td>
                    <td className="small">{o.status === "draft" ? "초안" : "확정"}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {sources.length > 0 && (
            <ol className="sources">
              {sources.map(s => (
                <li key={s.id} id={`src-${s.id}`}>
                  <a href={s.url} target="_blank" rel="noopener noreferrer">{s.citation}</a>
                  <span className="muted"> · 적용: {s.appliesTo}. 척도: {s.scale}. {s.note}</span>
                </li>
              ))}
            </ol>
          )}
        </div>
      </details>

      <details>
        <summary>블라인드스팟은 어떻게 정하나요?</summary>
        <div className="method-body">
          <p>매체 수가 성향마다 다르기 때문에(예: 수집 대상 중 보수 매체가 더 많으면 보수 매체 비율이 자연히 높게 나옴) 단순 비율 대신 <b>성향별 보도율</b>을 비교합니다. 보도율 = 그 성향 매체 중 이 사건을 보도한 매체 수 ÷ 보도 여부를 확인할 수 있는 그 성향 매체 수.</p>
          <ul>
            <li>성향이 분류된 매체 {BLIND.minCovered}곳 이상이 보도한 사건만 판정합니다.</li>
            <li>한쪽 성향의 보도율이 {BLIND.lowRate * 100}% 미만이고, 반대쪽 보도율은 {BLIND.highRate * 100}% 이상이면 그 쪽의 블라인드스팟입니다.</li>
            <li>보도율을 계산할 수 있는 매체가 그 성향에 {BLIND.minCheckable}곳 미만이면 판정하지 않습니다.</li>
            <li>사건이 시작되기 전부터 기사가 수집되지 않은 매체는 "보도 안 함"이 아니라 "확인할 수 없음"으로 따로 둡니다.</li>
            <li>제목만으로 묶으면 한 사건이 여러 묶음으로 쪼개집니다(예: 같은 방중 소식의 다른 국면). 그래서 더 느슨한 기준(유사도 {data.method.topicThreshold})으로 묶은 <b>같은 주제</b>의 다른 묶음에 기사를 낸 매체도 보도한 것으로 셉니다. 블라인드스팟을 덜 잡는 쪽으로 오류를 내도록 한 선택입니다.</li>
          </ul>
          <p>현재 분류된 매체는 진보 {pool.L}곳, 중도 {pool.C}곳, 보수 {pool.R}곳으로 고르지 않습니다. 진보 쪽은 매체 수가 적어 두세 곳의 보도 여부만으로 판정되므로, 진보 쪽 블라인드스팟은 보수 쪽보다 쉽게 나오고 신호도 약합니다. 판정 근거가 4곳 미만이면 사건 화면에 따로 밝힙니다.</p>
        </div>
      </details>

      <details>
        <summary>데이터는 어디서, 어떻게 모았나요?</summary>
        <div className="method-body">
          <p>{data.feeds.length}개 매체의 정치 섹션 RSS(MBC는 RSS가 없어 정치 섹션의 공개 기사 목록)에서 제목, 언론사, 날짜, 원문 링크만 모읍니다. 기사 본문은 저장하지 않습니다. 이 화면의 데이터는 {fmtTime(data.generatedAt)}에 만든 것으로, {fmtTime(data.window.from)}부터 {fmtTime(data.window.to)}까지의 기사 {data.articleCount}건을 묶었습니다.</p>
          <p>같은 사건 묶기: {data.method.similarity}. 유사도 임계값 {data.method.threshold}(같은 주제는 {data.method.topicThreshold}), 기사 사이 시간 차 {data.method.maxGapHours}시간 이내, 매체 {data.method.minOutlets}곳 이상이 다룬 묶음만 사건으로 보여 줍니다. 대표 제목은 묶음 안에서 다른 제목과 가장 비슷한 제목입니다.</p>
          <div className="table-wrap">
            <table>
              <caption className="sr-only">수집한 RSS 피드 상태</caption>
              <thead><tr><th scope="col">매체</th><th scope="col">수집 상태</th><th scope="col">기간 안 기사</th><th scope="col">수집된 기사 시각 범위</th></tr></thead>
              <tbody>
                {data.feeds.map(f => {
                  const span = data.outletSpans[f.outletId];
                  return (
                    <tr key={f.outletId}>
                      <th scope="row"><a href={f.url} target="_blank" rel="noopener noreferrer">{byId.get(f.outletId)?.name ?? f.outletId}</a></th>
                      <td>{f.ok ? "정상" : `실패 (${f.error})`}</td>
                      <td className="num">{span?.count ?? 0}</td>
                      <td className="small">{span ? `${fmtTime(span.from)} – ${fmtTime(span.to)}` : "–"}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </details>

      <details>
        <summary>한계</summary>
        <div className="method-body">
          <ul>
            <li>매체 단위 분류는 기사 하나하나의 논조를 반영하지 못하고, 한국 언론 지형은 진보–보수 한 축으로 다 설명되지 않습니다.</li>
            <li>RSS는 매체마다 최근 기사 수십 건만 보여 줍니다. 피드가 짧은 매체는 실제로 보도했어도 놓칠 수 있어, 자주 수집해 쌓을수록 정확해집니다.</li>
            <li>정치 섹션 피드만 봅니다. 같은 사건을 사회·경제 섹션에 실은 매체는 "보도 안 함"으로 보일 수 있습니다.</li>
            <li>정치 RSS를 찾지 못했거나 접근이 막힌 매체(중앙일보, 한국일보, 문화일보, KBS, YTN, 뉴스1, 채널A 등)는 빠져 있습니다.</li>
            <li>제목만으로 묶기 때문에 한 사건이 여러 묶음으로 나뉘거나, 다른 사건이 하나로 묶이는 오류가 있습니다.</li>
            <li>보도량이 곧 중요도는 아닙니다. 블라인드스팟은 "이쪽 매체만 보면 놓치기 쉬운 뉴스"라는 신호일 뿐, 어느 쪽이 옳다는 뜻이 아닙니다.</li>
          </ul>
        </div>
      </details>
    </section>
  );
}
