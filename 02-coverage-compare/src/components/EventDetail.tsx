import type { StoryEvent } from "../../pipeline/types.ts";
import { SIDE_NAME, sideOf, type Outlet, type Side, type Tally } from "../lib/coverage.ts";
import { fmtDate, fmtRange, fmtTime, pct } from "../lib/format.ts";
import { Bar, Chip } from "./Bar.tsx";

const COLS: Side[] = ["L", "C", "R", "U"];

export function EventDetail({ ev, t, outlets, headingId }: { ev: StoryEvent; t: Tally; outlets: Outlet[]; headingId: string }) {
  const byId = new Map(outlets.map(o => [o.id, o]));
  const missing = outlets.filter(o => t.status[o.id] === "missing");
  const related = outlets.filter(o => t.status[o.id] === "related");
  const unknown = outlets.filter(o => t.status[o.id] === "unknown");
  const groups = COLS.map(s => ({ s, items: ev.articles.filter(a => sideOf(byId.get(a.outletId)?.lean ?? null) === s) })).filter(g => g.items.length);
  const blindName = t.blind ? SIDE_NAME[t.blind] : "";

  return (
    <article className="detail-body" aria-labelledby={headingId}>
      <div>
        <span className="label">{fmtRange(ev.firstAt, ev.lastAt)} · 매체 {ev.outletIds.length}곳 · 기사 {ev.articles.length}건</span>
        <h2 id={headingId} className="detail-title">{ev.title}</h2>
        {ev.keywords.length > 0 && (
          <p className="keywords"><span className="sr-only">핵심어: </span>{ev.keywords.map(k => <span key={k}>#{k}</span>)}</p>
        )}
      </div>

      <section className="dist" aria-label="보도한 매체의 성향 분포">
        <span className="label">보도한 매체의 성향 분포</span>
        <Bar t={t} tall />
        <div className="nums">
          <span className="ink-L">진보 {t.counts.L}곳</span>
          <span>중도 {t.counts.C}곳</span>
          <span className="ink-R">보수 {t.counts.R}곳</span>
          {t.counts.U > 0 && <span>분류 없음 {t.counts.U}곳</span>}
        </div>
        <p className="rates">
          보도율(관련 기사 포함): 진보 매체 {t.pool.L}곳 중 {t.reach.L}곳({pct(t.rate.L)}) · 보수 매체 {t.pool.R}곳 중 {t.reach.R}곳({pct(t.rate.R)})
        </p>
      </section>

      {t.blind && (
        <div className="callout" role="note">
          <b>블라인드스팟</b> · {blindName} 성향 매체는 이 사건을 거의 다루지 않았어요. {blindName} 쪽 매체만 본다면 이 뉴스를 모르고 지나쳤을 가능성이 큽니다.
          {t.pool[t.blind] < 4 && (
            <span className="weak"> 다만 판정 근거가 된 {blindName} 매체가 {t.pool[t.blind]}곳뿐이라 신호가 약합니다.</span>
          )}
        </div>
      )}

      <section aria-label="헤드라인 비교">
        <span className="label">헤드라인 비교 · 제목을 누르면 원문으로 이동</span>
        <div className="heads">
          {groups.map(({ s, items }) => (
            <div key={s} className={`head-col ${s}`}>
              <Chip side={s}>{SIDE_NAME[s]} {new Set(items.map(a => a.outletId)).size}곳</Chip>
              <ul>
                {items.map(a => (
                  <li key={a.id}>
                    <a href={a.link} target="_blank" rel="noopener noreferrer" className="head-title">{a.title}</a>
                    <span className="head-meta">{byId.get(a.outletId)?.name ?? a.outletId}{a.publishedAt ? ` · ${a.dateOnly ? fmtDate(a.publishedAt) : fmtTime(a.publishedAt)}` : " · 시각 정보 없음"}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </section>

      {related.length > 0 && (
        <section className="outlet-group" aria-label="관련 기사를 낸 매체">
          <span className="label">다른 묶음에서 관련 기사를 낸 매체 ({related.length})</span>
          <div className="outlets">{related.map(o => <Chip key={o.id} side={sideOf(o.lean)}>{o.name}</Chip>)}</div>
          <p className="muted small">같은 큰 주제를 다른 각도로 다룬 기사가 있는 매체예요. 블라인드스팟 판정에서는 보도한 것으로 셉니다.</p>
        </section>
      )}

      <section className="outlet-group" aria-label="보도하지 않은 매체">
        <span className="label">보도하지 않은 매체 ({missing.length})</span>
        <div className="outlets">
          {missing.length ? missing.map(o => <Chip key={o.id} side={sideOf(o.lean)}>{o.name}</Chip>)
            : <span className="muted small">수집 범위 안의 모든 매체가 보도했어요.</span>}
        </div>
      </section>
      {unknown.length > 0 && (
        <section className="outlet-group" aria-label="확인할 수 없는 매체">
          <span className="label">확인할 수 없는 매체 ({unknown.length})</span>
          <div className="outlets">{unknown.map(o => <Chip key={o.id} side={sideOf(o.lean)}>{o.name}</Chip>)}</div>
          <p className="muted small">이 사건이 시작될 무렵의 기사가 수집되지 않은 매체예요(피드에 최근 기사만 남아 있거나 수집 실패). 보도 여부를 알 수 없어 보도율 계산에서 뺐습니다.</p>
        </section>
      )}
    </article>
  );
}
