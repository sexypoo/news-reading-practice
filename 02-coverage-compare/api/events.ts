// Vercel Function: GET /api/events
// RSS를 지금 받아 사건 묶음을 만들어 돌려준다(스냅샷과 같은 형식). 결과는 CDN에 30분 캐시한다.
// API 키가 필요한 소스(빅카인즈)는 이 서버 함수에서만 process.env로 읽는다. 브라우저로 키가 나가지 않는다.
import { FEEDS } from "../pipeline/feeds.ts";
import { fetchAll } from "../pipeline/rss.ts";
import { clusterArticles, outletSpans, CLUSTER_DEFAULTS } from "../pipeline/cluster.ts";
import type { EventsFile } from "../pipeline/types.ts";

export async function GET() {
  const now = new Date().toISOString();
  const { articles, report } = await fetchAll(FEEDS, now);
  const times = articles.map(a => Date.parse(a.publishedAt ?? a.seenAt));
  const to = Math.max(...times);
  const from = to - 72 * 3600e3;
  const kept = articles.filter((_, i) => times[i] >= from);
  const body: EventsFile = {
    generatedAt: now,
    window: { from: new Date(from).toISOString(), to: new Date(to).toISOString() },
    method: { similarity: "제목 글자 2-gram TF-IDF 코사인 유사도, 평균 연결 군집화", ...CLUSTER_DEFAULTS },
    feeds: report,
    articleCount: kept.length,
    outletSpans: outletSpans(kept),
    events: clusterArticles(kept),
  };
  return Response.json(body, {
    headers: { "cache-control": "public, s-maxage=1800, stale-while-revalidate=3600" },
  });
}
