import { useEffect, useRef, useState } from "react";
import { Compare } from "./components/Compare";
import { Feed } from "./components/Feed";
import { History, LeanLegend } from "./components/History";
import { Profile } from "./components/Profile";
import { Assumptions, Findings, References } from "./components/Research";
import { partisanHotPicker, pickCrossCutting, step } from "./model/policies";
import type { Policy } from "./model/policies";
import { DEFAULT_PRESET, PRESETS } from "./model/presets";
import type { PresetId } from "./model/presets";
import { click, composition, initialState, sides } from "./model/recommender";
import type { ModelParams, SimState, Video } from "./model/types";

const AUTO_CLICKS = 10;
const AUTO_INTERVAL = 650;
const newSeed = () => Math.floor(Math.random() * 2 ** 31);

const store = {
  get(k: string) { try { return localStorage.getItem(k); } catch { return null; } },
  set(k: string, v: string) { try { localStorage.setItem(k, v); } catch { /* 저장 못 해도 동작에는 지장 없음 */ } },
};

type Theme = "system" | "light" | "dark";
const THEME_NEXT: Record<Theme, Theme> = { system: "light", light: "dark", dark: "system" };
const THEME_LABEL: Record<Theme, string> = { system: "테마: 시스템", light: "테마: 라이트", dark: "테마: 다크" };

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
    <>
      <a className="skip" href="#sim">시뮬레이터로 건너뛰기</a>
      <header className="masthead wrap">
        <div className="brand">
          <div>
            <span className="label">Lab 4 · Filter bubble · 디지털 리터러시 포트폴리오</span>
            <h1>필터버블 시뮬레이터</h1>
          </div>
          <button className="btn ghost small" type="button" onClick={() => setTheme(THEME_NEXT[theme])} aria-label={`${THEME_LABEL[theme]}. 눌러서 바꾸기`}>{THEME_LABEL[theme]}</button>
        </div>
        <div className="spectrum" aria-hidden="true" />
        <div className="spectrum-legend label" aria-hidden="true"><span>진보</span><span>중도</span><span>보수</span></div>
      </header>

      <main className="wrap">
        <section className="intro" aria-labelledby="q">
          <h2 id="q">클릭 몇 번이면 피드가 기울어질까?</h2>
          <p>
            가상의 영상 추천 피드입니다. 끌리는 영상을 눌러 보세요. 추천 모델은 내가 누른 영상과 비슷한 성향, 더 자극적인 영상에 점수를 더 줍니다.
            모델의 가정은 실제 연구에서 가져왔고, 가정마다 근거가 얼마나 단단한지 아래에 밝혀 두었어요.
          </p>
          <p className="note">영상 제목, 조회수, 채널은 모두 <b>가상</b>입니다. 실제 유튜브 알고리즘을 재현한 것이 아니라, 연구가 밝힌 작동 원리를 단순화한 교육용 모형이에요.</p>
        </section>

        <section id="sim" aria-label="시뮬레이터" tabIndex={-1}>
          <fieldset className="presets">
            <legend className="label">모델 가정</legend>
            {(Object.keys(PRESETS) as PresetId[]).map((id) => (
              <label key={id} className={preset === id ? "seg on" : "seg"}>
                <input type="radio" name="preset" checked={preset === id} onChange={() => choosePreset(id)} />
                <b>{PRESETS[id].name}</b>
                <span>{PRESETS[id].summary}</span>
              </label>
            ))}
            {preset === "custom" && <p className="muted small">직접 조정한 값을 쓰는 중이에요. 다음 클릭부터 적용됩니다.</p>}
          </fieldset>

          <details className="tune">
            <summary>모델 수치 직접 조정</summary>
            <div className="sliders">
              {SLIDERS.map((s) => (
                <label key={s.key}>
                  <span className="row between"><span>{s.label}</span><output className="n">{params[s.key]}</output></span>
                  <input type="range" min={s.min} max={s.max} step={s.step} value={params[s.key]} onChange={(e) => setParam(s.key, +e.target.value)} />
                </label>
              ))}
            </div>
          </details>

          <div className="row controls">
            {auto ? (
              <button className="btn" type="button" onClick={() => setAuto(null)}>자동 클릭 멈추기</button>
            ) : (
              <>
                <button className="btn" type="button" onClick={() => { setMessage(""); setAuto(() => partisanHotPicker(-1)); }}>진보 쪽 자극적 영상만 {AUTO_CLICKS}번</button>
                <button className="btn" type="button" onClick={() => { setMessage(""); setAuto(() => partisanHotPicker(1)); }}>보수 쪽 자극적 영상만 {AUTO_CLICKS}번</button>
              </>
            )}
            <button className="btn ghost" type="button" onClick={cross} disabled={!!auto}>반대쪽 영상 일부러 보기</button>
            <button className="btn ghost" type="button" onClick={reset}>처음부터</button>
            <label className="toggle"><input type="checkbox" checked={showLean} onChange={(e) => setShowLean(e.target.checked)} /> 성향 표시</label>
          </div>
          <p className="sr-only" role="status" aria-live="polite">{auto || !message ? (sim.clicks ? announce(sim) : "") : message}</p>

          <div className="bubble">
            <div>
              <Feed feed={sim.feed} showLean={showLean} disabled={!!auto} onPick={pick} />
              {!showLean && <p className="muted small hint">성향 표시를 끄면 실제 피드처럼 성향 색과 라벨이 사라집니다. 기울기는 오른쪽 그래프에서만 보여요.</p>}
            </div>
            <aside className="side" aria-label="피드 분석">
              <div className="panel">
                <h3 className="label">피드 구성 변화</h3>
                <LeanLegend />
                <History history={sim.history} />
              </div>
              <div className="panel"><Profile state={sim} /></div>
            </aside>
          </div>
        </section>

        <section className="block" aria-labelledby="h-compare">
          <h2 id="h-compare">가정을 바꾸면 결과가 얼마나 달라질까</h2>
          <p className="lead">
            같은 영상 풀로 가정과 사용자 행동만 바꿔 봤습니다. 피드가 기우는 정도는 알고리즘 가정만큼이나 사용자가 무엇을 누르는지에 달려 있어요.
            연구에서도 알고리즘의 효과와 사용자 선택의 효과를 나누는 일이 핵심 쟁점입니다.
          </p>
          <div className="panel"><Compare /></div>
        </section>

        <section className="block" aria-labelledby="h-findings">
          <h2 id="h-findings">연구가 보여 준 것, 아직 논쟁 중인 것</h2>
          <Findings />
        </section>

        <section className="block" aria-labelledby="h-assume">
          <h2 id="h-assume">모델의 가정과 근거</h2>
          <p className="lead">
            <span className="ev ev-shown">연구가 보여 줌</span> 방향이 여러 연구에서 확인됨 ·{" "}
            <span className="ev ev-contested">논쟁 중</span> 연구끼리 결과가 엇갈림 ·{" "}
            <span className="ev ev-design">교육용 선택</span> 연구가 정해 주지 않아 시뮬레이터가 고른 구조나 값. 모든 수치의 <b>크기</b>는 실제 유튜브에서 잰 값이 아닙니다.
          </p>
          <Assumptions current={params} />
        </section>

        <section className="block" aria-labelledby="h-limits">
          <h2 id="h-limits">이 시뮬레이터의 한계</h2>
          <ul className="insights">
            <li>실제 추천 시스템은 공개되지 않은 신경망이고 수많은 신호를 씁니다. 여기서는 성향과 자극성 두 가지만 남겼어요.</li>
            <li>인용한 연구 대부분은 미국 자료이고, 한국 유튜브 추천을 직접 감사한 연구는 계정 두 개로 한 소규모 연구 정도입니다.</li>
            <li>진보·보수를 일부러 대칭으로 만들었습니다. 실제 연구는 비대칭을 보고하지만 방향이 서로 엇갈립니다.</li>
            <li>피드가 기우는 것과 생각이 바뀌는 것은 다릅니다. 대규모 실험에서 단기 노출은 태도를 거의 바꾸지 않았어요.</li>
          </ul>
        </section>

        <section className="block" aria-labelledby="h-refs">
          <h2 id="h-refs">참고 문헌</h2>
          <References />
        </section>
      </main>

      <footer>
        <div className="wrap">
          영상 제목, 채널, 조회수는 교육용으로 만든 <b>가상 예시</b>이며 실제 채널·인물·정당에 대한 평가가 아닙니다. 연구 서지는 2026년 10월에 확인했습니다.
        </div>
      </footer>
    </>
  );
}
