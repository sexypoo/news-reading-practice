// 뉴스 읽기 연습 시리즈의 네 앱. 배포 주소가 정해지면 url을 채운다.
// url이 null인 앱은 링크가 아닌 글자로만 보인다.
export const APPS: { id: string; name: string; url: string | null }[] = [
  { id: "framing-game", name: "프레이밍 게임", url: "https://sexypoo.github.io/news-reading-practice/01-framing-game/" },
  { id: "news-compare", name: "보도 비교", url: "https://sexypoo.github.io/news-reading-practice/02-coverage-compare/" },
  { id: "news-diet", name: "뉴스 식단", url: "https://sexypoo.github.io/news-reading-practice/03-news-diet/" },
  { id: "filter-bubble", name: "필터버블", url: "https://sexypoo.github.io/news-reading-practice/04-filter-bubble/" },
];
/** 이 앱의 id */
export const CURRENT_APP = "framing-game";
