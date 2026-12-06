import { useEffect, useState } from "react";
import { About } from "./components/About";
import { Result } from "./components/Result";
import { FreqHints, Survey } from "./components/Survey";
import { KNOWN_IDS } from "./lib/data";
import { CURRENT_APP, SERIES, SERIES_NAME } from "./lib/series";
import { STEPS } from "./lib/steps";
import { decodeAnswers, encodeAnswers } from "./lib/share";
import { clearAnswers, loadAnswers, saveAnswers } from "./lib/storage";
import { EMPTY_ANSWERS, type Answers } from "./lib/types";

type View = { name: "intro" } | { name: "survey"; step: number } | { name: "result" } | { name: "about" };
type Mode = "mine" | "shared" | "sample";
type Theme = "system" | "light" | "dark";

/** 가상의 예시 응답. 실제 사람의 응답이 아니다. 공정성 규칙에 따라 진보, 보수 언론사를 같은 수, 같은 빈도로 넣었다. */
const SAMPLE: Answers = {
  freq: { naver: 3, "yt-politics": 2, "yt-shorts": 3, community: 2, sns: 2, messenger: 1, hani: 1, jtbc: 1, chosun: 1, sbs: 1 },
  selfRated: {},
  selfPosition: 0,
};

/** localStorage나 링크에서 온 값을 지금 데이터에 맞게 정리한다(사라진 id 제거). */
const sanitize = (a: Answers | null): Answers | null => (a ? decodeAnswers("#" + encodeAnswers({ ...EMPTY_ANSWERS, ...a }), KNOWN_IDS) : null);

export default function App() {
  const [shared] = useState(() => sanitize(decodeAnswers(location.hash, KNOWN_IDS)));
  const [answers, setAnswers] = useState<Answers>(() => shared ?? sanitize(loadAnswers()) ?? EMPTY_ANSWERS);
  const [mode, setMode] = useState<Mode>(shared ? "shared" : "mine");
  const isShared = mode !== "mine";
  const [view, setView] = useState<View>(shared ? { name: "result" } : { name: "intro" });
  const [theme, setTheme] = useState<Theme>(() => {
    try {
      return (localStorage.getItem("news-diet:theme") as Theme) || "system";
    } catch {
      return "system";
    }
  });

  useEffect(() => {
    const el = document.documentElement;
    if (theme === "system") delete el.dataset.theme;
    else el.dataset.theme = theme;
    try {
      localStorage.setItem("news-diet:theme", theme);
    } catch {
      /* 무시 */
    }
  }, [theme]);

  const update = (a: Answers) => {
    setAnswers(a);
    if (!isShared) saveAnswers(a);
  };
  const startOwn = () => {
    history.replaceState(null, "", location.pathname);
    setMode("mine");
    const mine = sanitize(loadAnswers()) ?? EMPTY_ANSWERS;
    setAnswers(mine);
    setView({ name: "survey", step: 0 });
  };
  const hasAnswers = Object.values(answers.freq).some(Boolean);

  const go = (v: View) => setView(v);

  return (
    <div className="page">
      <a className="skip" href="#main">
        본문으로 건너뛰기
      </a>
      <header>
        {/* 시리즈 내비게이션. 주소가 있는 앱만 링크로, 없으면 글자로 보인다(src/lib/series.ts). */}
        <nav className="top" aria-label={SERIES_NAME}>
          <strong>{SERIES_NAME}</strong>
          {SERIES.map((app) =>
            app.id === CURRENT_APP ? (
              <a key={app.id} href="./" aria-current="page" onClick={(e) => (e.preventDefault(), go({ name: "intro" }))}>
                {app.name}
              </a>
            ) : app.url ? (
              <a key={app.id} href={app.url}>
                {app.name}
              </a>
            ) : (
              <span key={app.id} className="na">
                {app.name}
              </span>
            ),
          )}
        </nav>
        <nav className="sub" aria-label="뉴스 식단 메뉴">
          <button aria-current={view.name === "intro" ? "page" : undefined} onClick={() => go({ name: "intro" })}>
            처음
          </button>
          <button aria-current={view.name === "survey" ? "page" : undefined} onClick={() => (isShared ? startOwn() : go({ name: "survey", step: 0 }))}>
            진단하기
          </button>
          <button aria-current={view.name === "result" ? "page" : undefined} onClick={() => go({ name: "result" })} disabled={!hasAnswers}>
            결과
          </button>
          <button aria-current={view.name === "about" ? "page" : undefined} onClick={() => go({ name: "about" })}>
            방법과 데이터
          </button>
          <label className="theme">
            <span className="sr-only">화면 테마</span>
            <select value={theme} onChange={(e) => setTheme(e.target.value as Theme)}>
              <option value="system">시스템 테마</option>
              <option value="light">밝은 화면</option>
              <option value="dark">어두운 화면</option>
            </select>
          </label>
        </nav>
      </header>

      <main id="main">
        <FreqHints />
        {view.name === "intro" && (
          <Intro
            hasAnswers={hasAnswers && !isShared}
            onStart={() => (isShared ? startOwn() : go({ name: "survey", step: 0 }))}
            onResume={() => go({ name: "result" })}
            onSample={() => {
              setMode("sample"); // 예시는 내 저장소에 쓰지 않는다
              setAnswers(SAMPLE);
              go({ name: "result" });
            }}
            onClear={() => {
              clearAnswers();
              setAnswers(EMPTY_ANSWERS);
            }}
          />
        )}
        {view.name === "survey" && (
          <Survey
            step={view.step}
            answers={answers}
            onChange={update}
            onStep={(n) => go({ name: "survey", step: Math.max(0, Math.min(STEPS.length - 1, n)) })}
            onFinish={() => go({ name: "result" })}
          />
        )}
        {view.name === "result" && hasAnswers && (
          <Result answers={answers} mode={mode} onEdit={() => go({ name: "survey", step: 0 })} onRestart={startOwn} onAbout={() => go({ name: "about" })} />
        )}
        {view.name === "about" && <About />}
      </main>

      <footer className="end">
        <span>응답은 이 브라우저 밖으로 나가지 않아요.</span>
        <span>성향 색은 정당 색을 피했어요. 보라는 진보, 회색은 중도, 황토는 보수예요.</span>
        <span>{SERIES_NAME}의 네 도구 중 하나예요.</span>
      </footer>
    </div>
  );
}

function Intro({ hasAnswers, onStart, onResume, onSample, onClear }: { hasAnswers: boolean; onStart: () => void; onResume: () => void; onSample: () => void; onClear: () => void }) {
  return (
    <>
      <section className="row first" aria-labelledby="h-intro">
        <p className="name">뉴스 식단</p>
        <div className="body">
          <div className="block" style={{ gap: 32 }}>
            <h1 id="h-intro" className="display">
              나는 어떤 뉴스를 보고 있을까?
            </h1>
            <p className="lead">
              포털, 신문, 방송, 인터넷 언론, 유튜브, 커뮤니티 가운데 평소 보는 것과 빈도를 고르면, 내 정보 식단의 성향 분포, 매체 다양성, 출처 불명 비율, 그리고 스스로 생각하는 위치와 실제 위치의 차이를 보여 드려요. 7단계, 2~3분이면 끝나요.
            </p>
          </div>
          <div className="block" style={{ gap: 16 }}>
            <div className="actions">
              <button className="btn primary" onClick={onStart}>
                {hasAnswers ? "이어서 진단하기" : "진단 시작"}
              </button>
              {hasAnswers && (
                <button className="btn quiet" onClick={onResume}>
                  지난 결과 보기
                </button>
              )}
              <button className="btn quiet" onClick={onSample}>
                예시 결과 보기
              </button>
            </div>
            <p className="small quiet">예시는 가상의 대학생 A의 응답이에요.</p>
            {hasAnswers && (
              <p>
                <button className="linkish" onClick={onClear}>
                  이 브라우저에 저장된 내 응답 지우기
                </button>
              </p>
            )}
          </div>
        </div>
      </section>

      <section className="row" aria-labelledby="h-promise">
        <p className="name" id="h-promise">
          약속
        </p>
        <div className="body">
          <ul className="list pairs">
            <li>
              <b>브라우저 안에서만 계산</b>
              <span>응답은 서버로 보내지 않아요. 분석 도구도 없어요.</span>
            </li>
            <li>
              <b>근거 있는 성향 값만</b>
              <span>언론사 성향은 연구와 조사 출처를 달았고, 근거가 없으면 매기지 않았어요.</span>
            </li>
            <li>
              <b>계산식 공개</b>
              <span>점수 계산 방법과 진단 규칙을 결과 화면에 그대로 보여 줘요.</span>
            </li>
            <li>
              <b>설문 중엔 성향을 숨김</b>
              <span>답을 고를 때 ‘균형 있어 보이는 쪽’으로 끌리지 않게, 결과에서만 언론사 성향을 보여 줘요.</span>
            </li>
          </ul>
        </div>
      </section>
    </>
  );
}
