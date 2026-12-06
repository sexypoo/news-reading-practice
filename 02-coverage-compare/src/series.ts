// "뉴스 읽기 연습" 네 앱의 목록과 주소. 주소가 없으면(null) 내비게이션에 링크 없이 글자로만 보인다.
// 배포 주소가 정해지면 여기만 채운다.
export const SERIES = [
  { id: "framing-game", name: "프레이밍 게임", url: null },
  { id: "coverage-compare", name: "보도 비교", url: null },
  { id: "news-diet", name: "뉴스 식단", url: null },
  { id: "filter-bubble", name: "필터버블", url: null },
] as const satisfies readonly { id: string; name: string; url: string | null }[];

export const CURRENT_APP = "coverage-compare";
