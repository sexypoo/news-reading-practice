import { useState } from "react";

type Theme = "system" | "light" | "dark";
const NEXT: Record<Theme, Theme> = { system: "light", light: "dark", dark: "system" };
const NAME: Record<Theme, string> = { system: "시스템", light: "라이트", dark: "다크" };

function read(): Theme {
  try {
    const t = localStorage.getItem("theme");
    return t === "light" || t === "dark" ? t : "system";
  } catch {
    return "system";
  }
}

export function ThemeToggle() {
  const [theme, setTheme] = useState<Theme>(read);
  function change() {
    const t = NEXT[theme];
    setTheme(t);
    if (t === "system") delete document.documentElement.dataset.theme;
    else document.documentElement.dataset.theme = t;
    try { if (t === "system") localStorage.removeItem("theme"); else localStorage.setItem("theme", t); } catch { /* 저장 못 해도 동작 */ }
  }
  return (
    <button className="btn ghost small" onClick={change} aria-label={`테마: ${NAME[theme]}. 눌러서 ${NAME[NEXT[theme]]}로 바꾸기`}>
      테마 · {NAME[theme]}
    </button>
  );
}
