/*
 * "뉴스 읽기 연습" 시리즈의 앱 목록. 맨 위 내비게이션이 이 상수 하나만 본다.
 * 주소(url)는 배포 뒤에 채운다. null이면 링크가 아니라 글자로만 보인다.
 */
export const SERIES_NAME = "뉴스 읽기 연습";

export interface SeriesApp {
  id: "framing-game" | "coverage-compare" | "news-diet" | "filter-bubble";
  name: string;
  url: string | null;
}

export const SERIES_APPS: readonly SeriesApp[] = [
  { id: "framing-game", name: "프레이밍 게임", url: "https://sexypoo.github.io/news-reading-practice/01-framing-game/" },
  { id: "coverage-compare", name: "보도 비교", url: "https://sexypoo.github.io/news-reading-practice/02-coverage-compare/" },
  { id: "news-diet", name: "뉴스 식단", url: "https://sexypoo.github.io/news-reading-practice/03-news-diet/" },
  { id: "filter-bubble", name: "필터버블", url: "https://sexypoo.github.io/news-reading-practice/04-filter-bubble/" },
];

export const CURRENT_APP: SeriesApp["id"] = "filter-bubble";
