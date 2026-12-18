// "뉴스 읽기 연습" 네 앱의 목록과 주소. 주소가 없으면(null) 내비게이션에 링크 없이 글자로만 보인다.
// 배포 주소가 정해지면 여기만 채운다.
export const SERIES: readonly { id: string; name: string; url: string | null }[] = [
  { id: "framing-game", name: "프레이밍 게임", url: "https://sexypoo.github.io/news-reading-practice/01-framing-game/" },
  { id: "coverage-compare", name: "보도 비교", url: "https://sexypoo.github.io/news-reading-practice/02-coverage-compare/" },
  { id: "news-diet", name: "뉴스 식단", url: "https://sexypoo.github.io/news-reading-practice/03-news-diet/" },
  { id: "filter-bubble", name: "필터버블", url: "https://sexypoo.github.io/news-reading-practice/04-filter-bubble/" },
];

export const CURRENT_APP = "coverage-compare";
