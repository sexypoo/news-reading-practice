import { useState } from "react";
import type { StoryEvent } from "../../pipeline/types.ts";
import { SIDE_NAME, sideOf, type Outlet, type Side, type Tally } from "../lib/coverage.ts";
import { fmtDate, fmtRange, fmtTime, pct } from "../lib/format.ts";
import { Bar, Lean, Legend } from "./Bar.tsx";
import { Row } from "./Row.tsx";

const COLS: Side[] = ["L", "C", "R", "U"];

// 첫 화면: 사건 제목을 가장 크게, 그 아래 성향 막대와 글자 범례. 블라인드스팟은 상자 대신 글자로 알린다.
export function EventHero({ ev, t, rowName, headingId, intro, asOf }: {
  ev: StoryEvent; t: Tally; rowName: string; headingId: string; intro: React.ReactNode; asOf: string;
}) {
  const blindName = t.blind ? SIDE_NAME[t.blind] : "";
  return (
    <Row name={rowName} id="event">
      <p className="intro">{intro}</p>
      <p className="as-of">{asOf}</p>
      <h3 id={headingId} className="hero-title" tabIndex={-1}>{ev.title}</h3>
      <p className="meta">
        <span>{fmtRange(ev.firstAt, ev.lastAt)}</span>
        <span>매체 {ev.outletIds.length}곳</span>
        <span>기사 {ev.articles.length}건</span>
        {ev.keywords.length > 0 && <span><span className="sr-only">핵심어 </span>{ev.keywords.map(k => `#${k}`).join(" ")}</span>}
      </p>

      <div className="dist">
        <Bar t={t} />
        <Legend t={t} />
        <p className="rates">
          보도율(관련 기사 포함)은 진보 매체 {t.pool.L}곳 중 {t.reach.L}곳({pct(t.rate.L)}), 보수 매체 {t.pool.R}곳 중 {t.reach.R}곳({pct(t.rate.R)})입니다.
        </p>
      </div>

      {t.blind && (
        <p className="blindspot" role="note">
          <strong>{blindName} 쪽 블라인드스팟.</strong> {blindName} 성향 매체는 이 사건을 거의 다루지 않았어요. {blindName} 쪽 매체만 본다면 이 뉴스를 모르고 지나쳤을 가능성이 큽니다.
          {t.pool[t.blind] < 4 && (
            <span className="weak"> 다만 판정 근거가 된 {blindName} 매체가 {t.pool[t.blind]}곳뿐이라 신호가 약합니다.</span>
          )}
        </p>
      )}
    </Row>
  );
}

export function EventSections({ ev, t, outlets }: { ev: StoryEvent; t: Tally; outlets: Outlet[] }) {
  const byId = new Map(outlets.map(o => [o.id, o]));
  const missing = outlets.filter(o => t.status[o.id] === "missing");
  const related = outlets.filter(o => t.status[o.id] === "related");
  const unknown = outlets.filter(o => t.status[o.id] === "unknown");
  const groups = COLS.map(s => ({ s, items: ev.articles.filter(a => sideOf(byId.get(a.outletId)?.lean ?? null) === s) })).filter(g => g.items.length);

  return (
    <>
      <Row name="헤드라인 비교" id="headlines">
        <p className="note">같은 사건을 성향별로 나눠 놓았습니다. 제목을 누르면 원문으로 이동합니다.</p>
        <div className="heads">
          {groups.map(({ s, items }) => <HeadColumn key={`${ev.id}-${s}`} side={s} items={items} byId={byId} />)}
        </div>
      </Row>

      <Row name="보도하지 않은 매체" id="silent">
        <OutletGroup title={`보도하지 않은 매체 ${missing.length}곳`} outlets={missing}
          empty="수집 범위 안의 모든 매체가 보도했어요." />
        {related.length > 0 && (
          <OutletGroup title={`다른 묶음에서 관련 기사를 낸 매체 ${related.length}곳`} outlets={related}
            note="같은 큰 주제를 다른 각도로 다룬 기사가 있는 매체예요. 블라인드스팟 판정에서는 보도한 것으로 셉니다." />
        )}
        {unknown.length > 0 && (
          <OutletGroup title={`확인할 수 없는 매체 ${unknown.length}곳`} outlets={unknown}
            note="이 사건이 시작될 무렵의 기사가 수집되지 않은 매체예요(피드에 최근 기사만 남아 있거나 수집 실패). 보도 여부를 알 수 없어 보도율 계산에서 뺐습니다." />
        )}
      </Row>
    </>
  );
}

const SHOW = 3;

// 성향별 제목 목록. 처음엔 앞의 몇 건만 보여 주고 나머지는 펼쳐 본다.
function HeadColumn({ side, items, byId }: { side: Side; items: StoryEvent["articles"]; byId: Map<string, Outlet> }) {
  const [open, setOpen] = useState(false);
  const shown = open ? items : items.slice(0, SHOW);
  return (
    <section aria-label={`${SIDE_NAME[side]} 매체의 제목`}>
      <h3 className="head-side"><Lean side={side}>{SIDE_NAME[side]}</Lean> <span className="count">{new Set(items.map(a => a.outletId)).size}곳, 기사 {items.length}건</span></h3>
      <ul className="rules">
        {shown.map(a => (
          <li key={a.id}>
            <a href={a.link} target="_blank" rel="noopener noreferrer" className="head-title">{a.title}</a>
            <span className="head-meta">
              <span>{byId.get(a.outletId)?.name ?? a.outletId}</span>
              <span>{a.publishedAt ? (a.dateOnly ? fmtDate(a.publishedAt) : fmtTime(a.publishedAt)) : "시각 정보 없음"}</span>
            </span>
          </li>
        ))}
      </ul>
      {items.length > SHOW && (
        <button className="link-btn more-btn" aria-expanded={open} onClick={() => setOpen(!open)}>
          {open ? "접기" : `나머지 ${items.length - SHOW}건 보기`}
        </button>
      )}
    </section>
  );
}

function OutletGroup({ title, outlets, note, empty }: { title: string; outlets: Outlet[]; note?: string; empty?: string }) {
  return (
    <div className="outlet-group">
      <h3>{title}</h3>
      {outlets.length
        ? <p className="outlets">{outlets.map(o => <Lean key={o.id} side={sideOf(o.lean)}>{o.name}</Lean>)}</p>
        : <p className="note">{empty}</p>}
      {note && <p className="note">{note}</p>}
    </div>
  );
}
