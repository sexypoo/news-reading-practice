import { useEffect, useState } from "react";
import { Game } from "./components/Game";
import { Glossary } from "./components/Glossary";
import { Method } from "./components/Method";
import { APPS, CURRENT_APP } from "./apps";
import { applyTheme, loadTheme, type ThemePref } from "./lib/theme";

type View = "game" | "techniques" | "method";
const VIEWS: { id: View; name: string }[] = [
  { id: "game", name: "게임" },
  { id: "techniques", name: "기법 사전" },
  { id: "method", name: "분류 기준과 출처" },
];
const viewFromHash = (): View => {
  const h = window.location.hash.replace(/^#\/?/, "");
  return h === "techniques" || h === "method" ? h : "game";
};
const THEME_LABEL: Record<ThemePref, string> = { system: "시스템 테마", light: "라이트", dark: "다크" };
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
    window.scrollTo({ top: 0 });
    document.getElementById("main")?.focus();
  };

  return (
    <div className="page">
      <a className="skip" href="#main">본문으로 건너뛰기</a>
      <nav className="top" aria-label="뉴스 읽기 연습">
        <strong>뉴스 읽기 연습</strong>
        {APPS.map(a => a.id === CURRENT_APP
          ? <span key={a.id} className="app current" aria-current="page">{a.name}</span>
          : a.url
            ? <a key={a.id} className="app" href={a.url}>{a.name}</a>
            : <span key={a.id} className="app">{a.name}</span>)}
      </nav>
      <div className="local">
        <nav aria-label="이 앱의 화면">
          {VIEWS.map(v => (
            <button key={v.id} type="button" className="text-btn" aria-current={view === v.id ? "page" : undefined} onClick={() => go(v.id)}>{v.name}</button>
          ))}
        </nav>
        <button type="button" className="text-btn" onClick={() => setTheme(NEXT_THEME[theme])} aria-label={`화면 테마 ${THEME_LABEL[theme]}, 눌러서 ${THEME_LABEL[NEXT_THEME[theme]]}로 바꾸기`}>
          {THEME_LABEL[theme]}
        </button>
      </div>

      <main id="main" tabIndex={-1}>
        {/* 게임은 늘 마운트해 두고 숨기기만 한다. 다른 화면에 다녀오거나 뒤로 가기를 해도 진행이 남는다. */}
        <div hidden={view !== "game"}><Game onOpen={v => go(v)} /></div>
        {view === "techniques" && <Glossary />}
        {view === "method" && <Method />}
      </main>

      <footer className="end">
        헤드라인 저작권은 각 언론사에 있으며, 교육 목적으로 제목과 원문 링크만 인용합니다. 언론사 성향 분류는 공개된 조사(2021–22년 빅카인즈 전문가 설문)를 옮긴 것으로, 이 게임이 내린 평가가 아닙니다.{" "}
        <button type="button" className="text-btn inline" onClick={() => go("method")}>분류 기준 보기</button>
      </footer>
    </div>
  );
}
