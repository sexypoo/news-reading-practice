// 파이프라인과 화면이 함께 쓰는 데이터 형식.
// 기사 본문은 저장하지 않는다: 제목, 언론사, 날짜, 원문 링크만.

export type Article = {
  id: string; // 링크로 만든 짧은 해시
  outletId: string;
  title: string;
  link: string;
  publishedAt: string | null; // 피드에 날짜가 없으면 null
  dateOnly?: boolean; // 날짜만 알고 시각은 모름(한겨레)
  seenAt: string; // 처음 수집한 시각
  source: "rss" | "bigkinds";
};

export type StoryEvent = {
  id: string;
  topicId: string; // 같은 큰 주제(예: 한 사건의 여러 국면)에 속한 사건들이 같은 값을 가진다
  title: string; // 대표 헤드라인(묶음 안에서 다른 제목과 가장 비슷한 제목)
  keywords: string[];
  firstAt: string;
  lastAt: string;
  outletIds: string[];
  // 이 사건 묶음에는 없지만, 같은 큰 주제의 다른 묶음에서 관련 기사를 낸 매체
  relatedOutletIds: string[];
  articles: Article[];
};

export type EventsFile = {
  generatedAt: string;
  window: { from: string; to: string };
  method: { similarity: string; threshold: number; topicThreshold: number; relatedThreshold: number; minOutlets: number; maxGapHours: number };
  feeds: { outletId: string; url: string; ok: boolean; items: number; error?: string }[];
  articleCount: number;
  // 매체별로 수집된 기사의 시간 범위. 사건이 시작되기 전부터 기사가 모여 있어야 "보도하지 않음"이라고 말할 수 있다.
  outletSpans: Record<string, { from: string; to: string; count: number }>;
  events: StoryEvent[];
};
