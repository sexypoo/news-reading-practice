import { useEffect, useRef, useState } from "react";
import { Compare } from "./components/Compare";
import { Feed } from "./components/Feed";
import { History } from "./components/History";
import { LeanBar, LeanLegend } from "./components/LeanBar";
import { memo } from "./components/memo";
import { Profile } from "./components/Profile";
import { Assumptions, Findings, References } from "./components/Research";
import { partisanHotPicker, pickCrossCutting, step } from "./model/policies";
import type { Policy } from "./model/policies";
import { DEFAULT_PRESET, PRESETS } from "./model/presets";
import type { PresetId } from "./model/presets";
import { click, composition, initialState, sides } from "./model/recommender";
import type { ModelParams, SimState, Video } from "./model/types";
import { CURRENT_APP, SERIES_APPS, SERIES_NAME } from "./series";

const AUTO_CLICKS = 10;
const AUTO_INTERVAL = 650;
const newSeed = () => Math.floor(Math.random() * 2 ** 31);

const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* 저장 못 해도 동작에는 지장 없음 */ } },
};

type Theme = "system" | "light" | "dark";
const THEME_NEXT: Record<Theme, Theme> = { system: "light", light: "dark", dark: "system" };
const THEME_LABEL: Record<Theme, string> = { system: "시스템 테마", light: "밝은 테마", dark: "어두운 테마" };

const SLIDERS: { key: keyof ModelParams; label: string; min: number; max: number; step: number }[] = [
  { key: "learnRate", label: "클릭 반영 세기", min: 0, max: 3, step: 0.1 },
  { key: "retain", label: "기억 유지율", min: 0.8, max: 1, step: 0.01 },
  { key: "neighborPull", label: "극단 쪽 당김", min: 0, max: 1, step: 0.05 },
  { key: "arousalWeight", label: "자극성 가중치", min: 0, max: 3, step: 0.1 },
  { key: "exploreSlots", label: "개인화 밖 칸", min: 0, max: 3, step: 1 },
];

function announce(st: SimState) {
  const s = sides(composition(st.feed));
  return `${st.clicks}번째 클릭. 새 피드 6개 중 진보 쪽 ${s.L}개, 중도 ${s.C}개, 보수 쪽 ${s.R}개.`;
}

export default function App() {
  const [preset, setPreset] = useState<PresetId | "custom">(DEFAULT_PRESET);
  const [params, setParams] = useState<ModelParams>(PRESETS[DEFAULT_PRESET].params);
  const [sim, setSim] = useState<SimState>(() => initialState(newSeed()));
  const [showLean, setShowLean] = useState(true);
  const [auto, setAuto] = useState<Policy | null>(null);
  const [message, setMessage] = useState("");
  const [theme, setTheme] = useState<Theme>(() => (store.get("fb-theme") as Theme) || "system");
  const paramsRef = useRef(params);
  useEffect(() => { paramsRef.current = params; }, [params]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === "system") delete root.dataset.theme;
    else root.dataset.theme = theme;
    store.set("fb-theme", theme);
  }, [theme]);

  // 자동 클릭: 정해진 가상 시청자 규칙으로 10번 누른다
  useEffect(() => {
    if (!auto) return;
    let n = 0;
    const t = setInterval(() => {
      setSim((s) => step(s, auto, paramsRef.current));
      if (++n >= AUTO_CLICKS) setAuto(null);
    }, AUTO_INTERVAL);
    return () => clearInterval(t);
  }, [auto]);

  const reset = () => { setAuto(null); setSim(initialState(newSeed())); setMessage("처음 상태로 돌아갔어요."); };
  const pick = (v: Video) => { const next = click(sim, v, params); setSim(next); setMessage(announce(next)); };
  const cross = () => {
    const [v, seed] = pickCrossCutting(sim);
    const next = click({ ...sim, seed }, v, params);
    setSim(next);
    setMessage(`반대쪽 영상 하나를 찾아 봤어요: 「${v.title}」. ${announce(next)}`);
  };
  const choosePreset = (id: PresetId) => { setPreset(id); setParams(PRESETS[id].params); reset(); };
  const setParam = (key: keyof ModelParams, v: number) => { setPreset("custom"); setParams((p) => ({ ...p, [key]: v })); };

  return (
    <div className="page">
      <a className="skip" href="#feed">피드로 건너뛰기</a>
      <nav className="top" aria-label={SERIES_NAME}>
        <strong>{SERIES_NAME}</strong>
        {SERIES_APPS.map((app) =>
          app.id === CURRENT_APP ? (
            <span key={app.id} className="current" aria-current="page">{app.name}</span>
          ) : app.url ? (
            <a key={app.id} href={app.url}>{app.name}</a>
          ) : (
            <span key={app.id}>{app.name}</span>
          ),
        )}
        <button className="theme" type="button" onClick={() => setTheme(THEME_NEXT[theme])} aria-label={`지금 ${THEME_LABEL[theme]}. 눌러서 바꾸기`}>{THEME_LABEL[theme]}</button>
      </nav>

      <main>
        <section className="row hero" aria-labelledby="h-app">
          <h1 className="name" id="h-app">필터버블 시뮬레이터</h1>
          <div className="body">
            <p className="intro">
              가상의 영상 추천 피드입니다. 끌리는 영상을 눌러 보세요. 추천 모델은 내가 누른 영상과 비슷한 성향, 더 자극적인 영상에 점수를 더 줍니다.
            </p>
            <div id="feed" tabIndex={-1}>
              <Feed feed={sim.feed} showLean={showLean} disabled={!!auto} onPick={pick} />
            </div>

            <div className="now">
              <LeanBar counts={composition(sim.feed)} />
              <p className="memo">{memo(sim)}</p>
            </div>

            <div className="actions">
              {auto ? (
                <button className="btn primary" type="button" onClick={() => setAuto(null)}>자동 클릭 멈추기</button>
              ) : (
                <>
                  <button className="btn line" type="button" onClick={() => { setMessage(""); setAuto(() => partisanHotPicker(-1)); }}>진보 쪽 자극적 영상만 {AUTO_CLICKS}번</button>
                  <button className="btn line" type="button" onClick={() => { setMessage(""); setAuto(() => partisanHotPicker(1)); }}>보수 쪽 자극적 영상만 {AUTO_CLICKS}번</button>
                </>
              )}
              <button className="btn quiet" type="button" onClick={cross} disabled={!!auto}>반대쪽 영상 일부러 보기</button>
              <button className="btn quiet" type="button" onClick={reset}>처음부터</button>
              <label className="toggle"><input type="checkbox" checked={showLean} onChange={(e) => setShowLean(e.target.checked)} /> 성향 표시</label>
            </div>
            <p className="sr-only" role="status" aria-live="polite">{auto || !message ? (sim.clicks ? announce(sim) : "") : message}</p>
            <p className="note">
              {showLean ? "" : "성향 표시를 끄면 실제 피드처럼 성향 표시가 사라집니다. 기울기는 아래 막대와 그래프에서만 보여요. "}
              영상 제목, 조회수, 재생 시간은 모두 가상입니다. 실제 유튜브 알고리즘을 재현한 것이 아니라, 연구가 밝힌 작동 원리를 단순화한 교육용 모형이에요.
            </p>
          </div>
        </section>

        <section className="row" aria-labelledby="h-me">
          <h2 className="name" id="h-me">알고리즘이 추정한 나</h2>
          <div className="body"><Profile state={sim} /></div>
        </section>

        <section className="row" aria-labelledby="h-history">
          <h2 className="name" id="h-history">피드 구성 변화</h2>
          <div className="body">
            <LeanLegend />
            <History history={sim.history} />
          </div>
        </section>

        <section className="row" aria-labelledby="h-model">
          <h2 className="name" id="h-model">모델 가정</h2>
          <div className="body">
            <fieldset className="presets">
              <legend className="sr-only">모델 가정 고르기</legend>
              {(Object.keys(PRESETS) as PresetId[]).map((id) => (
                <label key={id} className={preset === id ? "option on" : "option"}>
                  <input type="radio" name="preset" checked={preset === id} onChange={() => choosePreset(id)} />
                  <b>{PRESETS[id].name}</b>
                  <span className="nick">{PRESETS[id].nickname}</span>
                  <span className="sum">{PRESETS[id].summary}</span>
                </label>
              ))}
            </fieldset>
            <p className="sub">가정을 바꾸면 피드가 처음 상태로 돌아갑니다.{preset === "custom" && " 지금은 직접 조정한 값을 쓰는 중이고, 다음 클릭부터 적용됩니다."}</p>
            <details className="tune">
              <summary>모델 수치 직접 조정</summary>
              <div className="sliders">
                {SLIDERS.map((s) => (
                  <label key={s.key}>
                    <span className="slider-head"><span>{s.label}</span><output>{params[s.key]}</output></span>
                    <input type="range" min={s.min} max={s.max} step={s.step} value={params[s.key]} onChange={(e) => setParam(s.key, +e.target.value)} />
                  </label>
                ))}
              </div>
            </details>
          </div>
        </section>

        <section className="row" aria-labelledby="h-compare">
          <h2 className="name" id="h-compare">가정 비교</h2>
          <div className="body">
            <h3 className="lead-title">가정을 바꾸면 결과가 얼마나 달라질까</h3>
            <p className="lead">
              같은 영상 풀로 가정과 사용자 행동만 바꿔 봤습니다. 피드가 기우는 정도는 알고리즘 가정만큼이나 사용자가 무엇을 누르는지에 달려 있어요.
              연구에서도 알고리즘의 효과와 사용자 선택의 효과를 나누는 일이 핵심 쟁점입니다.
            </p>
            <Compare />
          </div>
        </section>

        <section className="row" aria-labelledby="h-findings">
          <h2 className="name" id="h-findings">연구</h2>
          <div className="body">
            <h3 className="lead-title">연구가 보여 준 것, 아직 논쟁 중인 것</h3>
            <Findings />
          </div>
        </section>

        <section className="row" aria-labelledby="h-assume">
          <h2 className="name" id="h-assume">가정과 근거</h2>
          <div className="body">
            <h3 className="lead-title">모델의 가정과 근거</h3>
            <ul className="ev-key">
              <li><span className="ev ev-shown">연구가 보여 줌</span>방향이 여러 연구에서 확인됨</li>
              <li><span className="ev ev-contested">논쟁 중</span>연구끼리 결과가 엇갈림</li>
              <li><span className="ev ev-design">교육용 선택</span>연구가 정해 주지 않아 시뮬레이터가 고른 구조나 값</li>
            </ul>
            <p className="lead">모든 수치의 크기는 실제 유튜브에서 잰 값이 아닙니다.</p>
            <Assumptions current={params} />
          </div>
        </section>

        <section className="row" aria-labelledby="h-limits">
          <h2 className="name" id="h-limits">한계</h2>
          <div className="body">
            <h3 className="lead-title">이 시뮬레이터의 한계</h3>
            <ul className="list plain">
              <li>실제 추천 시스템은 공개되지 않은 신경망이고 수많은 신호를 씁니다. 여기서는 성향과 자극성 두 가지만 남겼어요.</li>
              <li>인용한 연구 대부분은 미국 자료이고, 한국 유튜브 추천을 직접 감사한 연구는 계정 두 개로 한 소규모 연구 정도입니다.</li>
              <li>진보와 보수를 일부러 대칭으로 만들었습니다. 실제 연구는 비대칭을 보고하지만 방향이 서로 엇갈립니다.</li>
              <li>피드가 기우는 것과 생각이 바뀌는 것은 다릅니다. 대규모 실험에서 단기 노출은 태도를 거의 바꾸지 않았어요.</li>
            </ul>
          </div>
        </section>

        <section className="row" aria-labelledby="h-refs">
          <h2 className="name" id="h-refs">참고 문헌</h2>
          <div className="body"><References /></div>
        </section>
      </main>

      <footer className="end">
        영상 제목, 채널, 조회수는 교육용으로 만든 가상 예시이며 실제 채널, 인물, 정당에 대한 평가가 아닙니다. 연구 서지는 2026년 10월에 확인했습니다.
      </footer>
    </div>
  );
}
