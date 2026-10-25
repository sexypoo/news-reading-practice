import { store } from "./storage";

export type ThemePref = "system" | "light" | "dark";
const KEY = "framing-game:theme";

export function loadTheme(): ThemePref {
  const v = store.get(KEY);
  return v === "light" || v === "dark" ? v : "system";
}
export function applyTheme(pref: ThemePref) {
  const root = document.documentElement;
  if (pref === "system") delete root.dataset.theme;
  else root.dataset.theme = pref;
  store.set(KEY, pref);
}
