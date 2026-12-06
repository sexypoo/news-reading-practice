import type { Answers } from "./types";

/** 응답은 이 브라우저의 localStorage에만 둔다(서버 전송 없음). 저장소를 못 쓰는 환경이면 조용히 건너뛴다. */
const KEY = "news-diet:answers:v1";

export function loadAnswers(): Answers | null {
  try {
    const raw = localStorage.getItem(KEY);
    return raw ? (JSON.parse(raw) as Answers) : null;
  } catch {
    return null;
  }
}
export function saveAnswers(a: Answers) {
  try {
    localStorage.setItem(KEY, JSON.stringify(a));
  } catch {
    /* 저장 불가: 무시 */
  }
}
export function clearAnswers() {
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* 무시 */
  }
}
