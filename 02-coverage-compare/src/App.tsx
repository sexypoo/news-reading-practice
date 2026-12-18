import { useId, useMemo, useState } from "react";
import snapshot from "../data/events.json";
import outletsJson from "../data/outlets.json";
import type { EventsFile } from "../pipeline/types.ts";
import { describe, maxCoveringForBlind, sideOf, tally, type OutletsFile, type Tally } from "./lib/coverage.ts";
import { fmtFull, fmtLongDay, fmtTime } from "./lib/format.ts";
import { Bar } from "./components/Bar.tsx";
import { EventHero, EventSections } from "./components/EventDetail.tsx";
import { Method } from "./components/Method.tsx";
import { Row } from "./components/Row.tsx";
import { ThemeToggle } from "./components/ThemeToggle.tsx";
import { CURRENT_APP, SERIES } from "./series.ts";
import type { StoryEvent } from "../pipeline/types.ts";

// data/outlets.json은 shared/outlets.json의 복사본이다(npm run sync:outlets). 여기서 값을 고치지 않는다.
const LEANS = outletsJson as OutletsFile;
const OUTLETS = LEANS.outlets;
type Filter = "all" | "blindL" | "blindR";
type EventRow = { ev: StoryEvent; t: Tally };

// 서버 함수가 없는 정적 배포(GitHub Pages)에서는 VITE_NO_API=1로 빌드해 "최신 묶음 받기"를 숨긴다.
const HAS_API = import.meta.env.VITE_NO_API !== "1";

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
  const pool = { L: 0, R: 0 };
  outlets.forEach(o => { const s = sideOf(o.lean); if (s === "L" || s === "R") pool[s]++; });
  // 사건은 보도한 매체가 많은 순서로 정렬되어 있어, 고르지 않았을 때는 첫 사건이 가장 많이 보도된 사건이다.
  const current = rows.find(r => r.ev.id === sel) ?? rows[0];
  const siblings = current ? rows.filter(r => r !== current && r.ev.topicId === current.ev.topicId) : [];
  const q = query.trim().toLowerCase();
  const list = rows.filter(r =>
    r !== current &&
    (filter === "all" || r.t.blind === (filter === "blindL" ? "L" : "R")) &&
    (!q || r.ev.title.toLowerCase().includes(q) || r.ev.articles.some(a => a.title.toLowerCase().includes(q))),
  );
  // 같은 주제의 사건은 목록에서 한 덩어리로 묶는다(첫 사건 아래에 나머지).
  const topics: EventRow[][] = [];
  const byTopic = new Map<string, EventRow[]>();
  for (const r of list) {
    const g = byTopic.get(r.ev.topicId);
    if (g) g.push(r);
    else { const ng = [r]; byTopic.set(r.ev.topicId, ng); topics.push(ng); }
  }
  const headingId = `${uid}-title`;

  function choose(id: string) {
    setSel(id);
    // 고른 사건이 첫 화면 자리로 올라가므로, 제목으로 스크롤하고 초점을 옮긴다.
    requestAnimationFrame(() => {
      document.getElementById("event")?.scrollIntoView({ block: "start" });
      document.getElementById(headingId)?.focus({ preventScroll: true });
    });
  }

  async function fetchLatest() {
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
  const asOf = `${fmtFull(data.generatedAt)}에 모은 ${fmtLongDay(data.window.from)}부터 ${fmtLongDay(data.window.to)}까지의 기사 ${data.articleCount}건 기준`;
  const blindNote = (
    <>
      블라인드스팟이 되려면 한쪽 성향 매체 중 아주 적은 곳만 보도해야 합니다. 지금 분류된 매체는 진보 {pool.L}곳, 보수 {pool.R}곳이라
      진보 쪽은 {pool.L}곳 중 {maxCoveringForBlind(pool.L)}곳 이하, 보수 쪽은 {pool.R}곳 중 {maxCoveringForBlind(pool.R)}곳 이하가 보도해야 합니다.
      매체 수가 다르면 한쪽에 몰려 나오기 쉽고, 피드가 짧은 매체는 "확인할 수 없음"이 되어 판정에서 빠집니다.
    </>
  );

  return (
    <div className="page">
      <a href="#main" className="skip">본문으로 건너뛰기</a>
      <nav className="top" aria-label="뉴스 읽기 연습">
        <strong>뉴스 읽기 연습</strong>
        {SERIES.map(a => {
          const here = a.id === CURRENT_APP;
          if (a.url) return <a key={a.id} href={a.url} aria-current={here ? "page" : undefined}>{a.name}</a>;
          return <span key={a.id} className={here ? "here" : undefined} aria-current={here ? "page" : undefined}>{a.name}</span>;
        })}
        <ThemeToggle />
      </nav>

      <main id="main">
        <h1 className="sr-only">보도 비교: 누가 이 뉴스를 다뤘고, 누가 침묵했나</h1>
        {current ? (
          <>
            <EventHero ev={current.ev} t={current.t} headingId={headingId}
              rowName={current.ev.id === rows[0].ev.id ? "가장 많이 보도된 사건" : "고른 사건"}
              asOf={asOf}
              intro={<>실제 정치 기사를 사건별로 묶어, 보도한 언론사의 성향과 다루지 않은 매체를 보여 줍니다. 한쪽 성향 매체만 주로 다룬 사건은 <b>블라인드스팟</b>으로 표시해요.</>} />
            {siblings.length > 0 && (
              <Row name="같은 주제의 다른 사건" id="topic">
                <ul className="rules siblings">
                  {siblings.map(({ ev, t }) => (
                    <li key={ev.id}>
                      <button className="story small" onClick={() => choose(ev.id)}>
                        <span className="story-title">{ev.title}</span>
                        <Bar t={t} thin />
                        <span className="meta"><span>매체 {ev.outletIds.length}곳</span><span>{fmtTime(ev.lastAt)}</span></span>
                      </button>
                    </li>
                  ))}
                </ul>
              </Row>
            )}
            <EventSections ev={current.ev} t={current.t} outlets={outlets} />
          </>
        ) : (
          <Row name="사건" id="event"><p className="intro">묶인 사건이 없어요. {asOf}</p></Row>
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
          {filter !== "all" && (
            <p className="note filter-note">
              {counts[filter] === 0
                ? <>지금 데이터에는 {filter === "blindL" ? "진보" : "보수"} 쪽 블라인드스팟이 없습니다. 한쪽 성향 매체가 거의 다루지 않은 사건이 없다는 뜻이에요. </>
                : null}
              {blindNote}
            </p>
          )}
          {filter === "all" && counts.blindL !== counts.blindR && (
            <p className="note filter-note">
              블라인드스팟이 진보 쪽 {counts.blindL}건, 보수 쪽 {counts.blindR}건으로 한쪽에 몰려 있습니다. {blindNote}
            </p>
          )}

          <ul className="stories rules">
            {topics.length === 0 && (filter === "all" || counts[filter] > 0) && <li className="note">조건에 맞는 사건이 없어요.</li>}
            {topics.map(group => (
              <li key={group[0].ev.topicId}>
                <StoryButton row={group[0]} onChoose={choose} />
                {group.length > 1 && (
                  <div className="same-topic">
                    <p className="note">같은 주제의 사건 {group.length - 1}건 더</p>
                    <ul>
                      {group.slice(1).map(r => (
                        <li key={r.ev.id}><StoryButton row={r} onChoose={choose} small /></li>
                      ))}
                    </ul>
                  </div>
                )}
              </li>
            ))}
          </ul>
        </Row>

        <Row name="데이터" id="data">
          <p className="meta">
            <span>{live === "live" ? "서버에서 받은 최신 묶음" : "저장된 스냅샷"}</span>
            <span>{fmtFull(data.generatedAt)} 수집</span>
            <span>매체 {outlets.length}곳</span>
            <span>기사 {data.articleCount}건</span>
            <span>사건 {data.events.length}개</span>
          </p>
          {HAS_API ? (
            <>
              <div className="actions">
                <button className="btn primary" onClick={fetchLatest} disabled={live === "loading"}>
                  {live === "loading" ? "받는 중" : "서버에서 최신 묶음 받기"}
                </button>
              </div>
              <p className="note actions-note">서버는 언론사 RSS를 다시 받아 사건을 묶고, 같은 결과를 30분 동안 저장해 둡니다. 30분 안에 다시 누르면 저장된 묶음이 옵니다.</p>
              {live === "error" && <p className="note bad" role="status">서버 함수(/api/events)에 연결하지 못해 스냅샷을 그대로 보여 줍니다. 배포 환경에서만 동작해요.</p>}
            </>
          ) : (
            <p className="note actions-note">스냅샷은 하루 두 번(오전 7시, 오후 7시) 언론사 RSS를 자동으로 다시 모아 새로 만듭니다.</p>
          )}
        </Row>

        <Method data={data} outlets={outlets} leans={LEANS} />
      </main>

      <footer className="end">
        <p>기사 제목과 링크의 저작권은 각 언론사에 있습니다. 본문은 저장하지 않으며 제목을 누르면 원문으로 이동합니다. 디지털 리터러시 포트폴리오 프로젝트.</p>
      </footer>
    </div>
  );
}

function StoryButton({ row: { ev, t }, onChoose, small = false }: { row: EventRow; onChoose: (id: string) => void; small?: boolean }) {
  return (
    <button className={`story${small ? " small" : ""}`} onClick={() => onChoose(ev.id)}>
      <span className="story-title">{ev.title}</span>
      <Bar t={t} thin />
      <span className="meta">
        <span>매체 {ev.outletIds.length}곳</span>
        <span>{fmtTime(ev.lastAt)}</span>
        {t.blind && <strong className="blind-tag">{t.blind === "L" ? "진보" : "보수"} 쪽 블라인드스팟</strong>}
      </span>
      <span className="sr-only">{describe(t)}</span>
    </button>
  );
}
