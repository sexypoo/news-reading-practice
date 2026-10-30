import { useId, useMemo, useState } from "react";
import snapshot from "../data/events.json";
import outletsJson from "../data/outlets.json";
import type { EventsFile } from "../pipeline/types.ts";
import { describe, tally, type OutletsFile } from "./lib/coverage.ts";
import { fmtTime } from "./lib/format.ts";
import { Bar } from "./components/Bar.tsx";
import { EventDetail } from "./components/EventDetail.tsx";
import { Method } from "./components/Method.tsx";
import { ThemeToggle } from "./components/ThemeToggle.tsx";
import { useMedia } from "./lib/useMedia.ts";

// data/outlets.json은 shared/outlets.json의 복사본이다(npm run sync:outlets). 여기서 값을 고치지 않는다.
const LEANS = outletsJson as OutletsFile;
const OUTLETS = LEANS.outlets;
type Filter = "all" | "blindL" | "blindR";

export default function App() {
  const [data, setData] = useState<EventsFile>(snapshot as EventsFile);
  const [live, setLive] = useState<"idle" | "loading" | "live" | "error">("idle");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const narrow = useMedia("(max-width: 860px)");
  const uid = useId();

  // 수집 대상 매체만 화면에 쓴다(피드가 없는 매체를 "보도 안 함"으로 세지 않도록).
  const outlets = useMemo(() => OUTLETS.filter(o => data.feeds.some(f => f.outletId === o.id)), [data]);
  const rows = useMemo(() => data.events.map(ev => ({ ev, t: tally(ev, outlets, data) })), [data, outlets]);
  const counts = { all: rows.length, blindL: rows.filter(r => r.t.blind === "L").length, blindR: rows.filter(r => r.t.blind === "R").length };
  const q = query.trim().toLowerCase();
  const list = rows.filter(r =>
    (filter === "all" || r.t.blind === (filter === "blindL" ? "L" : "R")) &&
    (!q || r.ev.title.toLowerCase().includes(q) || r.ev.articles.some(a => a.title.toLowerCase().includes(q))),
  );
  const current = list.find(r => r.ev.id === sel) ?? (narrow ? undefined : list[0]);
  const draft = OUTLETS.some(o => o.status === "draft");

  async function fetchLive() {
    setLive("loading");
    try {
      const res = await fetch("/api/events");
      if (!res.ok || !res.headers.get("content-type")?.includes("json")) throw new Error(String(res.status));
      setData(await res.json());
      setSel(null);
      setLive("live");
    } catch {
      setLive("error");
    }
  }

  const filters: [Filter, string][] = [["all", "전체"], ["blindL", "진보 쪽 블라인드스팟"], ["blindR", "보수 쪽 블라인드스팟"]];

  return (
    <>
      <a href="#main" className="skip">본문으로 건너뛰기</a>
      <header className="masthead">
        <div className="wrap">
          <div className="topline">
            <span className="label">Frame Lab · 02 Coverage</span>
            <ThemeToggle />
          </div>
          <div className="brand">
            <h1>누가 이 뉴스를 다뤘고, 누가 침묵했나</h1>
            <p>실제 정치 기사를 사건별로 묶어, 보도한 언론사의 성향 분포와 다루지 않은 매체를 보여 줍니다. 한쪽 성향 매체만 주로 다룬 사건은 <b>블라인드스팟</b>으로 표시해요.</p>
          </div>
          <div className="spectrum" aria-hidden="true" />
          <div className="spectrum-legend" aria-hidden="true"><span className="label">진보</span><span className="label">중도</span><span className="label">보수</span></div>
        </div>
      </header>

      <main id="main" className="wrap">
        {draft && (
          <p className="draft-banner" role="note">
            <b>분류 기준 검토 중</b> · 언론사 성향 값은 출처가 있는 초안이며 아직 확정되지 않았습니다. <a href="#method">분류 방법과 출처 보기</a>
          </p>
        )}

        <div className="statusline">
          <p className="small muted">
            {live === "live" ? "실시간 수집" : "스냅샷"} · {fmtTime(data.generatedAt)} 기준 · 매체 {outlets.length}곳 · 기사 {data.articleCount}건 · 사건 {data.events.length}개
          </p>
          <button className="btn ghost small" onClick={fetchLive} disabled={live === "loading"}>
            {live === "loading" ? "수집 중…" : "지금 다시 수집"}
          </button>
          {live === "error" && <p className="small bad" role="status">서버 함수(/api/events)에 연결하지 못해 스냅샷을 그대로 보여 줍니다. 배포 환경에서만 동작해요.</p>}
        </div>

        <div className="toolbar">
          <div className="filters" role="group" aria-label="사건 거르기">
            {filters.map(([f, name]) => (
              <button key={f} aria-pressed={filter === f} onClick={() => setFilter(f)}>
                {name} <span className="count">{counts[f]}</span>
              </button>
            ))}
          </div>
          <label className="search">
            <span className="sr-only">제목 검색</span>
            <input type="search" placeholder="제목 검색 (예: 법무장관)" value={query} onChange={e => setQuery(e.target.value)} />
          </label>
        </div>
        <p className="sr-only" role="status" aria-live="polite">사건 {list.length}개</p>

        <div className="compare">
          <ul className="stories" aria-label="사건 목록">
            {list.length === 0 && <li className="empty muted">조건에 맞는 사건이 없어요.</li>}
            {list.map(({ ev, t }) => {
              const on = current?.ev.id === ev.id;
              return (
                <li key={ev.id}>
                  <button className="story" aria-expanded={narrow ? on : undefined} aria-current={!narrow && on ? "true" : undefined}
                    onClick={() => setSel(narrow && on ? null : ev.id)}>
                    <span className="meta">
                      <span>{ev.outletIds.length}개 매체 · {fmtTime(ev.lastAt)}</span>
                      {t.blind && <span className="blind">{t.blind === "L" ? "진보" : "보수"} 쪽 블라인드스팟</span>}
                    </span>
                    <span className="story-title">{ev.title}</span>
                    <Bar t={t} />
                    <span className="sr-only">{describe(t)}</span>
                  </button>
                  {narrow && on && <div className="panel detail inline"><EventDetail ev={ev} t={t} outlets={outlets} headingId={`${uid}-d`} /></div>}
                </li>
              );
            })}
          </ul>
          {!narrow && (
            <div className="panel detail" aria-live="polite">
              {current ? <EventDetail ev={current.ev} t={current.t} outlets={outlets} headingId={`${uid}-d`} /> : <p className="muted">사건을 고르세요.</p>}
            </div>
          )}
        </div>

        <Method data={data} outlets={outlets} leans={LEANS} />
      </main>

      <footer className="wrap footer small muted">
        <p>기사 제목과 링크의 저작권은 각 언론사에 있습니다. 본문은 저장하지 않으며 제목을 누르면 원문으로 이동합니다. 디지털 리터러시 포트폴리오 프로젝트.</p>
      </footer>
    </>
  );
}
