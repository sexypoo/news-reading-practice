import { useId, useMemo, useState } from "react";
import snapshot from "../data/events.json";
import outletsJson from "../data/outlets.json";
import type { EventsFile } from "../pipeline/types.ts";
import { describe, tally, type OutletsFile } from "./lib/coverage.ts";
import { fmtTime } from "./lib/format.ts";
import { Bar } from "./components/Bar.tsx";
import { EventHero, EventSections } from "./components/EventDetail.tsx";
import { Method } from "./components/Method.tsx";
import { Row } from "./components/Row.tsx";
import { ThemeToggle } from "./components/ThemeToggle.tsx";

// data/outlets.json은 shared/outlets.json의 복사본이다(npm run sync:outlets). 여기서 값을 고치지 않는다.
const LEANS = outletsJson as OutletsFile;
const OUTLETS = LEANS.outlets;
type Filter = "all" | "blindL" | "blindR";

// 네 앱의 주소가 정해지면 바꾼다(README 참고).
const APPS = [
  { name: "프레이밍 게임", href: "#" },
  { name: "보도 비교", href: "#", current: true },
  { name: "뉴스 식단", href: "#" },
  { name: "필터버블", href: "#" },
];

export default function App() {
  const [data, setData] = useState<EventsFile>(snapshot as EventsFile);
  const [live, setLive] = useState<"idle" | "loading" | "live" | "error">("idle");
  const [filter, setFilter] = useState<Filter>("all");
  const [query, setQuery] = useState("");
  const [sel, setSel] = useState<string | null>(null);
  const uid = useId();

  // 수집 대상 매체만 화면에 쓴다(피드가 없는 매체를 "보도 안 함"으로 세지 않도록).
  const outlets = useMemo(() => OUTLETS.filter(o => data.feeds.some(f => f.outletId === o.id)), [data]);
  const rows = useMemo(() => data.events.map(ev => ({ ev, t: tally(ev, outlets, data) })), [data, outlets]);
  const counts = { all: rows.length, blindL: rows.filter(r => r.t.blind === "L").length, blindR: rows.filter(r => r.t.blind === "R").length };
  // 사건은 보도한 매체가 많은 순서로 정렬되어 있어, 고르지 않았을 때는 첫 사건이 가장 많이 보도된 사건이다.
  const current = rows.find(r => r.ev.id === sel) ?? rows[0];
  const q = query.trim().toLowerCase();
  const list = rows.filter(r =>
    r !== current &&
    (filter === "all" || r.t.blind === (filter === "blindL" ? "L" : "R")) &&
    (!q || r.ev.title.toLowerCase().includes(q) || r.ev.articles.some(a => a.title.toLowerCase().includes(q))),
  );
  const headingId = `${uid}-title`;

  function choose(id: string) {
    setSel(id);
    // 고른 사건이 첫 화면 자리로 올라가므로, 제목으로 스크롤하고 초점을 옮긴다.
    requestAnimationFrame(() => {
      document.getElementById("event")?.scrollIntoView({ block: "start" });
      document.getElementById(headingId)?.focus({ preventScroll: true });
    });
  }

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
    <div className="page">
      <a href="#main" className="skip">본문으로 건너뛰기</a>
      <nav className="top" aria-label="뉴스 읽기 연습">
        <strong>뉴스 읽기 연습</strong>
        {APPS.map(a => <a key={a.name} href={a.href} aria-current={a.current ? "page" : undefined}>{a.name}</a>)}
        <ThemeToggle />
      </nav>

      <main id="main">
        <h1 className="sr-only">보도 비교: 누가 이 뉴스를 다뤘고, 누가 침묵했나</h1>
        {current ? (
          <>
            <EventHero ev={current.ev} t={current.t} headingId={headingId}
              rowName={current.ev.id === rows[0].ev.id ? "가장 많이 보도된 사건" : "고른 사건"}
              intro={<>실제 정치 기사를 사건별로 묶어, 보도한 언론사의 성향과 다루지 않은 매체를 보여 줍니다. 한쪽 성향 매체만 주로 다룬 사건은 <b>블라인드스팟</b>으로 표시해요.</>} />
            <EventSections ev={current.ev} t={current.t} outlets={outlets} />
          </>
        ) : (
          <Row name="사건" id="event"><p className="intro">묶인 사건이 없어요.</p></Row>
        )}

        <Row name="다른 사건" id="list">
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

          <ul className="stories rules">
            {list.length === 0 && <li className="note">조건에 맞는 사건이 없어요.</li>}
            {list.map(({ ev, t }) => (
              <li key={ev.id}>
                <button className="story" onClick={() => choose(ev.id)}>
                  <span className="story-title">{ev.title}</span>
                  <Bar t={t} thin />
                  <span className="meta">
                    <span>매체 {ev.outletIds.length}곳</span>
                    <span>{fmtTime(ev.lastAt)}</span>
                    {t.blind && <strong className="blind-tag">{t.blind === "L" ? "진보" : "보수"} 쪽 블라인드스팟</strong>}
                  </span>
                  <span className="sr-only">{describe(t)}</span>
                </button>
              </li>
            ))}
          </ul>
        </Row>

        <Row name="데이터" id="data">
          <p className="meta">
            <span>{live === "live" ? "실시간 수집" : "스냅샷"}</span>
            <span>{fmtTime(data.generatedAt)} 기준</span>
            <span>매체 {outlets.length}곳</span>
            <span>기사 {data.articleCount}건</span>
            <span>사건 {data.events.length}개</span>
          </p>
          <div className="actions">
            <button className="btn primary" onClick={fetchLive} disabled={live === "loading"}>
              {live === "loading" ? "수집 중" : "지금 다시 수집"}
            </button>
          </div>
          {live === "error" && <p className="note bad" role="status">서버 함수(/api/events)에 연결하지 못해 스냅샷을 그대로 보여 줍니다. 배포 환경에서만 동작해요.</p>}
        </Row>

        <Method data={data} outlets={outlets} leans={LEANS} />
      </main>

      <footer className="end">
        <p>기사 제목과 링크의 저작권은 각 언론사에 있습니다. 본문은 저장하지 않으며 제목을 누르면 원문으로 이동합니다. 디지털 리터러시 포트폴리오 프로젝트.</p>
      </footer>
    </div>
  );
}
