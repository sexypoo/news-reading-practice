import { useEffect, useState } from "react";
import { Game } from "./components/Game";
import { Glossary } from "./components/Glossary";
import { Method } from "./components/Method";
import { applyTheme, loadTheme, type ThemePref } from "./lib/theme";

type View = "game" | "techniques" | "method";
const VIEWS: { id: View; name: string }[] = [
  { id: "game", name: "게임" },
  { id: "techniques", name: "기법 사전" },
  { id: "method", name: "분류 기준과 출처" },
];
// 시리즈의 네 앱. 배포 주소가 정해지면 href를 채운다(README 참고).
const APPS = [
  { name: "프레이밍 게임", href: "#", current: true },
  { name: "보도 비교", href: "#" },
  { name: "뉴스 식단", href: "#" },
  { name: "필터버블", href: "#" },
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
        {APPS.map(a => <a key={a.name} href={a.href} aria-current={a.current ? "page" : undefined}>{a.name}</a>)}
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
        {view === "game" && <Game onOpen={v => go(v)} />}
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
