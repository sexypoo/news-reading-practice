import type { Article, EventsFile } from "./types.js";
import { clusterArticles, outletSpans, CLUSTER_DEFAULTS } from "./cluster.js";

export const SIMILARITY = "제목 글자 2-gram TF-IDF 코사인 유사도, 평균 연결 군집화";

// 기사 목록에서 최근 keepHours시간 창을 잘라 사건 묶음 파일을 만든다. 수집 스크립트와 서버 함수가 함께 쓴다.
// 기사가 하나도 없으면 시간 창을 정할 수 없으므로 null을 돌려준다(부르는 쪽에서 오류로 처리).
export function buildEventsFile(
  articles: Article[],
  feeds: EventsFile["feeds"],
  now: string,
  { keepHours = 72, ...overrides }: Partial<typeof CLUSTER_DEFAULTS> & { keepHours?: number } = {},
): EventsFile | null {
  if (articles.length === 0) return null;
  const opts = { ...CLUSTER_DEFAULTS, ...overrides };
  const timeOf = (a: Article) => Date.parse(a.publishedAt ?? a.seenAt);
  const latest = Math.min(Date.parse(now), Math.max(...articles.map(timeOf)));
  const from = latest - keepHours * 3600e3;
  const kept = articles
    .filter(a => timeOf(a) >= from)
    .sort((a, b) => a.outletId.localeCompare(b.outletId) || a.id.localeCompare(b.id));
  return {
    generatedAt: now,
    window: { from: new Date(from).toISOString(), to: new Date(latest).toISOString() },
    method: { similarity: SIMILARITY, ...opts },
    feeds,
    articleCount: kept.length,
    outletSpans: outletSpans(kept),
    events: clusterArticles(kept, opts),
  };
}
