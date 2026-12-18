/**
 * "뉴스 읽기 연습" 시리즈의 네 앱. 주소가 정해진 앱만 링크로 보이고, null이면 글자로만 보인다.
 * 배포 후 주소가 정해지면 여기만 채우면 된다.
 */
export interface SeriesApp {
  id: string;
  name: string;
  url: string | null;
}

export const SERIES_NAME = "뉴스 읽기 연습";
export const SERIES: SeriesApp[] = [
  { id: "framing-game", name: "프레이밍 게임", url: "https://sexypoo.github.io/news-reading-practice/01-framing-game/" },
  { id: "coverage-compare", name: "보도 비교", url: "https://sexypoo.github.io/news-reading-practice/02-coverage-compare/" },
  { id: "news-diet", name: "뉴스 식단", url: "https://sexypoo.github.io/news-reading-practice/03-news-diet/" },
  { id: "filter-bubble", name: "필터버블", url: "https://sexypoo.github.io/news-reading-practice/04-filter-bubble/" },
];
/** 이 앱의 id */
export const CURRENT_APP = "news-diet";
