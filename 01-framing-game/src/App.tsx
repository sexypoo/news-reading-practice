import { useEffect, useState } from "react";
import { Game } from "./components/Game";
import { Glossary } from "./components/Glossary";
import { Method } from "./components/Method";
import { applyTheme, loadTheme, type ThemePref } from "./lib/theme";

type View = "game" | "techniques" | "method";
const VIEWS: { id: View; small: string; name: string }[] = [
  { id: "game", small: "PLAY", name: "프레이밍 게임" },
  { id: "techniques", small: "GUIDE", name: "기법 사전" },
  { id: "method", small: "DATA", name: "분류 기준 · 출처" },
];
const viewFromHash = (): View => {
  const h = window.location.hash.replace(/^#\/?/, "");
  return h === "techniques" || h === "method" ? h : "game";
};
const THEME_LABEL: Record<ThemePref, string> = { system: "시스템", light: "라이트", dark: "다크" };
const NEXT_THEME: Record<ThemePref, ThemePref> = { system: "light", light: "dark", dark: "system" };

export default function App() {
  const [view, setView] = useState<View>(viewFromHash);
  const [theme, setTheme] = useState<ThemePref>(loadTheme);

  useEffect(() => { applyTheme(theme); }, [theme]);
  useEffect(() => {
    const onHash = () => { if (!window.location.hash.startsWith("#result")) setView(viewFromHash()); };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onHash);
    return () => { window.removeEventListener("hashchange", onHash); window.removeEventListener("popstate", onHash); };
  }, []);

  const go = (v: View) => {
    // 게임 화면은 해시를 비워 둔다(공유 결과 링크와 섞이지 않게).
    if (v === "game") history.pushState(null, "", window.location.pathname);
    else history.pushState(null, "", `#/${v}`);
    setView(v);
    document.getElementById("main")?.focus();
  };

  return (
    <>
      <a className="skip" href="#main">본문으로 건너뛰기</a>
      <header className="masthead">
        <div className="wrap">
          <div className="brand">
            <div>
              <span className="label">Frame Lab · 01</span>
              <h1>헤드라인 프레이밍 게임</h1>
            </div>
            <p>같은 사건도 어떤 단어로 전하느냐에 따라 다르게 읽힙니다. 실제 헤드라인으로 프레임을 찾아보세요.</p>
          </div>
          <div className="spectrum" aria-hidden="true" />
          <div className="spectrum-legend" aria-hidden="true"><span className="label">진보</span><span className="label">보수</span></div>
          <div className="navrow">
            <nav className="tabs" aria-label="화면">
              {VIEWS.map(v => (
                <button key={v.id} type="button" aria-current={view === v.id ? "page" : undefined} onClick={() => go(v.id)}>
                  <small>{v.small}</small>{v.name}
                </button>
              ))}
            </nav>
            <button type="button" className="theme" onClick={() => setTheme(NEXT_THEME[theme])} aria-label={`화면 테마: ${THEME_LABEL[theme]}. 눌러서 ${THEME_LABEL[NEXT_THEME[theme]]}로 바꾸기`}>
              <span aria-hidden="true">{theme === "dark" ? "☾" : theme === "light" ? "☀" : "◐"}</span> {THEME_LABEL[theme]}
            </button>
          </div>
        </div>
      </header>

      <main id="main" className="wrap" tabIndex={-1}>
        {view === "game" && <Game onOpen={v => go(v)} />}
        {view === "techniques" && <Glossary />}
        {view === "method" && <Method />}
      </main>

      <footer>
        <div className="wrap">
          헤드라인 저작권은 각 언론사에 있으며, 교육 목적으로 제목과 원문 링크만 인용합니다. 언론사 성향 분류는 공개된 조사(2021–22년 빅카인즈 전문가 설문)를 옮긴 것으로, 이 게임이 내린 평가가 아닙니다.
          {" "}<button type="button" className="linkish" onClick={() => go("method")}>분류 기준 보기</button>
        </div>
      </footer>
    </>
  );
}
