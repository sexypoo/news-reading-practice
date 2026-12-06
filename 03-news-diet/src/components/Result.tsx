import { useEffect, useMemo, useRef, useState } from "react";
import { LEAN_IS_DRAFT, OUTLETS, OUTLET_BY_ID, SOURCES } from "../lib/data";
import { diagnose, recommend } from "../lib/diagnose";
import { FREQ_LABEL, FREQ_WEIGHT, SELF_NAME, SIDE_NAME, SIDES, computeDiet, leanLabel, selfToScale, type DietResult } from "../lib/score";
import { GROUPS, type Answers, type DietSource, type Lean, type SelfLean } from "../lib/types";
import { Method } from "./Method";
import { ShareBar } from "./ShareBar";
import { GROUP_SHADE, fmt, pct, roundShares, signed } from "../lib/format";
import { sideText } from "../lib/lean";
import { DraftBadge, LeanChip } from "./ui";

const OUTLET_COUNT = OUTLETS.length;
const RATED_WITH_LEAN = OUTLETS.filter((o) => o.lean !== null).length;
const CENTER_NAMES = OUTLETS.filter((o) => o.lean === 0).map((o) => o.name);

/** 식단 척도 −1(진보)~+1(보수)를 축 위 위치(%)로. */
const pos = (v: number) => `${((v + 1) / 2) * 100}%`;
const ORIGIN_LABEL: Record<DietSource["origin"], string> = {
  rated: "근거 있음",
  "unrated-outlet": "분류 없음",
  aggregator: "혼합(포털)",
  unrated: "분류 불가",
  unclear: "출처 불명",
};

interface Props {
  answers: Answers;
  mode: "mine" | "shared" | "sample";
  onEdit: () => void;
  onRestart: () => void;
  onAbout: () => void;
}

export function Result({ answers, mode, onEdit, onRestart, onAbout }: Props) {
  const shared = mode !== "mine";
  // 공유 이미지가 r이 바뀔 때만 다시 그려지도록 응답이 같으면 같은 결과 객체를 쓴다.
  const r = useMemo(() => computeDiet(SOURCES, answers), [answers]);
  const tips = diagnose(r, CENTER_NAMES);
  // 방송사 성향은 논조가 아니라 시청자 구성 기준이라, 식단에 들어간 방송사를 제목 아래에서 밝힌다.
  const ratedTv = SOURCES.filter((s) => s.group === "방송" && s.origin === "rated" && (answers.freq[s.id] ?? 0) > 0).map((s) => s.name);
  const rec = recommend(SOURCES, answers, r);
  const used = SOURCES.filter((s) => (answers.freq[s.id] ?? 0) > 0);
  const headRef = useRef<HTMLHeadingElement>(null);
  const [revealed, setRevealed] = useState(false);
  useEffect(() => {
    headRef.current?.focus();
    window.scrollTo({ top: 0 });
    // 결과를 볼 때 형광펜이 한 번 칠해진다(이 화면의 유일한 움직임).
    const t = setTimeout(() => setRevealed(true), 300);
    return () => clearTimeout(t);
  }, []);

  return (
    <>
      <section className={`row first${revealed ? " revealed" : ""}`} aria-labelledby="h-result">
        <p className="name">{mode === "shared" ? "공유받은 진단 결과" : mode === "sample" ? "예시, 가상의 대학생 A" : "진단 결과"}</p>
        <div className="body">
          <div className="block" style={{ gap: 28 }}>
            <h1 id="h-result" ref={headRef} tabIndex={-1} className="display question">
              {r.avgLean === null ? (
                "성향을 말할 수 없는 식단"
              ) : (
                <>
                  내 식단은 <mark className="hl">{leanLabel(r.avgLean)}</mark> 쪽
                </>
              )}
            </h1>
            {ratedTv.length > 0 && (
              <p className="small">
                {ratedTv.join(", ")}의 성향은 보도 논조가 아니라 그 채널을 즐겨 보는 시청자 구성(한국갤럽 2025년 4분기)을 기준으로 분류했어요.
              </p>
            )}
            <p className="lead">
              언론사 성향은 방송은 한국갤럽 2025년 4분기(시청자 성향 구성), 신문은 빅카인즈 2021–22년 전문가 설문 분류에서 가져왔어요{LEAN_IS_DRAFT && <> (초안)</>}. 방향(진보, 중도, 보수)만 쓰고, 근거가 있는 곳은 {OUTLET_COUNT}곳 중 {RATED_WITH_LEAN}곳이에요.{" "}
              <button className="linkish" style={{ fontSize: "inherit" }} onClick={onAbout}>
                근거 보기
              </button>
            </p>
            {LEAN_IS_DRAFT && (
              <p>
                <DraftBadge />
              </p>
            )}
          </div>
          <div className="actions">
            {shared ? (
              <button className="btn primary" onClick={onRestart}>
                내 식단도 진단하기
              </button>
            ) : (
              <button className="btn primary" onClick={onEdit}>
                응답 고치기
              </button>
            )}
          </div>
        </div>
      </section>

      <section className="row" aria-labelledby="h-pos">
        <h2 className="name" id="h-pos">
          성향 위치
        </h2>
        <div className="body">
          <div className="stats" style={{ gridTemplateColumns: "repeat(2, minmax(0, 1fr))" }}>
            <div className="stat">
              <p className="big">{r.avgLean === null ? "–" : signed(r.avgLean)}</p>
              <p className="small">실제 식단 {r.avgLean === null ? "계산 불가" : leanLabel(r.avgLean)}</p>
            </div>
            <div className="stat">
              <p className="big quiet">{answers.selfPosition === null ? "–" : signed(selfToScale(answers.selfPosition))}</p>
              <p className="small">내가 생각하는 나 {answers.selfPosition === null ? "답하지 않음" : SELF_NAME[answers.selfPosition]}</p>
            </div>
          </div>
          <div className="block" style={{ gap: 16 }}>
            <Axis r={r} self={answers.selfPosition} />
            <ul className="marks">
              <li>
                <i className="diet" aria-hidden="true" />
                실제 식단
              </li>
              <li>
                <i className="self" aria-hidden="true" />
                내가 생각하는 나
              </li>
              {r.avgLeanWithSelf !== null && (
                <li>
                  <i className="with" aria-hidden="true" />내 느낌 포함 {leanLabel(r.avgLeanWithSelf)} ({signed(r.avgLeanWithSelf)})
                </li>
              )}
            </ul>
            <p className="small quiet" style={{ maxWidth: "34em" }}>
              성향 위치는 성향 근거가 있는 언론사만으로 계산해요. −1은 그 언론사가 모두 진보, +1은 모두 보수라는 뜻이에요. 이번 식단에서는 전체의 {pct(r.coverage)}가 여기에 해당해요.
              {r.gap !== null && Math.abs(r.gap) >= 0.25 && ` 스스로 생각하는 위치와 ${fmt(Math.abs(r.gap), 2)}(자기 위치 척도로 ${fmt(Math.abs(r.gap) * 2, 1)}칸) 차이가 나요.`}
            </p>
          </div>
        </div>
      </section>

      <section className="row" aria-labelledby="h-score">
        <h2 className="name" id="h-score">
          점수
        </h2>
        <div className="body">
          <div className="stats">
            <Stat label="성향 균형" value={r.balance} unit="/100" hint="진보, 중도, 보수가 고를수록 높음" />
            <Stat label="매체 다양성" value={r.variety} unit="/100" hint="여섯 종류 경로가 고를수록 높음" />
            <Stat label="실질 매체 수" value={r.effectiveSources ? fmt(r.effectiveSources, 1) : null} unit="곳" hint={`고른 출처 ${r.usedCount}곳을 빈도로 보정`} />
            <Stat label="출처 불명" value={Math.round(r.unclearShare * 100)} unit="%" hint="커뮤니티, SNS, 메신저, 추천 피드" />
            <Stat label="성향 판단 가능" value={Math.round(r.coverage * 100)} unit="%" hint="근거 있는 언론사 비중" />
            <Stat label="포털(혼합)" value={Math.round(r.aggregatorShare * 100)} unit="%" hint="여러 언론사가 섞여 있음" />
          </div>
        </div>
      </section>

      <section className="row" aria-labelledby="h-dist">
        <h2 className="name" id="h-dist">
          무엇을 먹고 있나
        </h2>
        <div className="body">
          <Distribution r={r} />
        </div>
      </section>

      <section className="row" aria-labelledby="h-tips">
        <h2 className="name" id="h-tips">
          진단
        </h2>
        <div className="body">
          <ul className="list">
            {tips.map((t) => (
              <li key={t.id} style={{ display: "grid", gap: 6 }}>
                <p style={{ maxWidth: "34em" }}>{t.text}</p>
                <p className="xs quiet">규칙: {t.rule}</p>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="row" aria-labelledby="h-rec">
        <h2 className="name" id="h-rec">
          더해 볼 만한 매체
        </h2>
        <div className="body">
          {rec ? (
            <div className="block">
              <p className="quiet" style={{ maxWidth: "34em" }}>
                지금 식단에서 가장 적은 {SIDE_NAME[rec.side]} 쪽 언론사 중 아직 안 보는 곳을, 매체 종류가 겹치지 않게 골랐어요. 성향 값의 근거는 ‘방법과 데이터’에 있어요.
              </p>
              <ul className="list">
                {rec.picks.map((p) => (
                  <li key={p.id} className="actions" style={{ gap: "8px 24px" }}>
                    <strong style={{ fontSize: "var(--fs-l)" }}>{p.name}</strong>
                    <span className="quiet small">{p.group}</span>
                    <LeanChip lean={p.lean} />
                  </li>
                ))}
              </ul>
            </div>
          ) : (
            <p className="quiet" style={{ maxWidth: "34em" }}>
              성향 근거가 있는 언론사를 고르지 않아 추천을 만들 수 없어요. 대신 포털에서 본 기사의 언론사 이름을 확인하는 것부터 시작해 보세요.
            </p>
          )}
          <p className="small quiet" style={{ maxWidth: "34em" }}>
            성향과 상관없이, 같은 사건을 통신사 기사(사실 위주)와 비교하거나 언론사들이 운영하는 팩트체크 기사를 함께 찾아보는 습관도 도움이 돼요.
          </p>
        </div>
      </section>

      {!shared && <ShareBar answers={answers} r={r} />}

      <section className="row" aria-labelledby="h-mine">
        <h2 className="name" id="h-mine">
          내가 고른 출처
        </h2>
        <div className="body">
          <div className="tablewrap">
            <table>
              <thead>
                <tr>
                  <th scope="col">출처</th>
                  <th scope="col">빈도(가중치)</th>
                  <th scope="col">성향</th>
                </tr>
              </thead>
              <tbody>
                {used.map((s) => {
                  const f = answers.freq[s.id] ?? 0;
                  const selfLean = answers.selfRated[s.id] as Lean | undefined;
                  return (
                    <tr key={s.id}>
                      <th scope="row">
                        {s.name}
                        <div className="detail" style={{ fontWeight: 400 }}>
                          {s.group}
                        </div>
                      </th>
                      <td className="num" style={{ whiteSpace: "nowrap" }}>
                        {FREQ_LABEL[f]} ({FREQ_WEIGHT[f]})
                      </td>
                      <td>
                        <LeanChip lean={s.lean} unknownLabel={ORIGIN_LABEL[s.origin]} />
                        {selfLean !== undefined && <div className="detail">내 느낌 {sideText(selfLean)}</div>}
                        {s.origin === "rated" && OUTLET_BY_ID[s.id]?.status === "draft" && <div className="detail">초안</div>}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </section>

      <Method r={r} answers={answers} />
    </>
  );
}

function Stat({ label, value, unit, hint }: { label: string; value: number | string | null; unit: string; hint: string }) {
  return (
    <div className="stat">
      <p className="n">
        {value === null ? "–" : value}
        {value !== null && <small>{unit}</small>}
      </p>
      <p className="l">{label}</p>
      <p className="hint">{hint}</p>
    </div>
  );
}

function Axis({ r, self }: { r: DietResult; self: SelfLean | null }) {
  const desc = [
    r.avgLean === null ? "실제 식단 위치는 계산할 수 없음" : `실제 식단 위치 ${signed(r.avgLean)} (${leanLabel(r.avgLean)})`,
    self === null ? "" : `스스로 생각하는 위치 ${signed(selfToScale(self))} (${SELF_NAME[self]})`,
  ]
    .filter(Boolean)
    .join(", ");
  return (
    <div>
      <div className="axis" role="img" aria-label={`진보 −1부터 보수 +1까지의 척도. ${desc}`}>
        <div className="line" />
        {[-1, -0.5, 0, 0.5, 1].map((t) => (
          <div key={t} className="tick" style={{ left: pos(t) }} />
        ))}
        {self !== null && <div className="mark self" style={{ left: pos(selfToScale(self)) }} />}
        {r.avgLeanWithSelf !== null && <div className="mark with" style={{ left: pos(r.avgLeanWithSelf) }} />}
        {r.avgLean !== null && <div className="mark diet" style={{ left: pos(r.avgLean) }} />}
      </div>
      <div className="axis-ends" aria-hidden="true">
        <span>진보 −1</span>
        <span>중도 0</span>
        <span>보수 +1</span>
      </div>
    </div>
  );
}

function Distribution({ r }: { r: DietResult }) {
  const other = r.total - r.ratedWeight;
  const parts = [
    ...SIDES.map((s) => ({ key: s, label: `${SIDE_NAME[s]} 언론사`, w: r.sideShare[s] * r.ratedWeight })),
    { key: "N", label: "성향 계산 제외", w: other },
  ];
  // 비율은 항목마다 따로 반올림하지 않고 합이 100이 되게 나눈다(최대 잉여 방식).
  const partPct = roundShares(parts.map((p) => p.w));
  const groupPct = roundShares(GROUPS.map((g) => r.groupWeight[g]));
  const knownPct = roundShares(SIDES.map((s) => r.sideShare[s]));
  const sideSummary = parts.map((p, i) => `${p.label} ${partPct[i]}%`).join(", ");
  const groupSummary = GROUPS.map((g, i) => `${g} ${groupPct[i]}%`).join(", ");
  return (
    <>
      <div className="block" style={{ gap: 14 }}>
        <h3 className="small">성향, 전체 식단 기준</h3>
        <div className="bar" role="img" aria-label={sideSummary}>
          {parts.map((p) => p.w > 0 && <span key={p.key} className={`sw-${p.key}`} style={{ flex: p.w }} />)}
        </div>
        <ul className="bar-legend" style={{ marginTop: 0 }}>
          {parts.map((p, i) => (
            <li key={p.key}>
              <i className={`sw-${p.key}`} aria-hidden="true" />
              {p.label} {partPct[i]}%
            </li>
          ))}
        </ul>
        {r.ratedWeight > 0 && (
          <p className="small quiet">
            성향을 알 수 있는 부분만 놓고 보면 진보 {knownPct[0]}%, 중도 {knownPct[1]}%, 보수 {knownPct[2]}%예요.
          </p>
        )}
      </div>
      <div className="block" style={{ gap: 14 }}>
        <h3 className="small">매체 종류</h3>
        <div className="bar" role="img" aria-label={groupSummary}>
          {GROUPS.map((g, i) => (r.groupWeight[g] > 0 ? <span key={g} style={{ flex: r.groupWeight[g], background: "var(--ink)", opacity: GROUP_SHADE[i] }} /> : null))}
        </div>
        <ul className="bar-legend" style={{ marginTop: 0 }}>
          {GROUPS.map((g, i) => (
            <li key={g}>
              <i style={{ background: "var(--ink)", opacity: GROUP_SHADE[i] }} aria-hidden="true" />
              {g} {groupPct[i]}%
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}
