import type { Article } from "./types.ts";
import { hashId } from "./rss.ts";

// 빅카인즈 Open API 어댑터 (선택). BIGKINDS_API_KEY가 있을 때만 쓴다.
// 근거: 빅카인즈 OpenAPI 사용자 지침서 V1.49(2024-12-10). 키가 없어 실제 응답으로는 검증하지 못했다.
// - 인증: POST 본문 {"access_key": KEY, "argument": {...}}
// - /issue_ranking: 하루 10개 이슈와 각 이슈의 기사 id 묶음(news_cluster)
// - /search/news: news_ids로 기사 메타데이터(title, provider, published_at, provider_link_page) 조회
// 빅카인즈가 이미 사건을 묶어 주므로, 이 경로를 쓰면 제목 유사도 묶기 대신 빅카인즈의 묶음을 쓸 수 있다.

const BASE = "https://tools.kinds.or.kr";

// 빅카인즈 provider(언론사명) → 이 프로젝트의 outletId
export const PROVIDER_TO_OUTLET: Record<string, string> = {
  조선일보: "chosun", 동아일보: "donga", 한겨레: "hani", 경향신문: "khan", 국민일보: "kmib", 세계일보: "segye",
  서울신문: "seoul", 한국경제: "hankyung", 중앙일보: "joongang", 한국일보: "hankook", 문화일보: "munhwa",
  KBS: "kbs", MBC: "mbc", SBS: "sbs", YTN: "ytn", OBS: "obs", 매일경제: "mk",
};

async function call<T>(path: string, key: string, argument: object): Promise<T> {
  const res = await fetch(BASE + path, {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ access_key: key, argument }),
    signal: AbortSignal.timeout(20000),
  });
  const json = (await res.json()) as { result: number; reason?: string; return_object: unknown };
  if (json.result !== 0) throw new Error(`BigKinds ${path}: ${json.reason ?? json.result}`);
  return json.return_object as T;
}

type Topic = { topic: string; topic_rank: number; news_cluster: string[] };
type Doc = { news_id: string; title: string; provider: string; published_at: string; provider_link_page: string };

// 하루치 이슈 묶음을 가져와 [{ topic, articles }] 로 돌려준다. 본문(content)은 요청하지 않는다.
export async function fetchIssues(key: string, date: string, seenAt = new Date().toISOString()) {
  const { topics } = await call<{ topics: Topic[] }>("/issue_ranking", key, { date, provider: [] });
  const ids = [...new Set(topics.flatMap(t => t.news_cluster))];
  const { documents } = await call<{ documents: Doc[] }>("/search/news", key, {
    news_ids: ids,
    fields: ["title", "provider", "published_at", "provider_link_page"],
  });
  const byId = new Map(documents.map(d => [d.news_id, d]));
  return topics.map(t => ({
    topic: t.topic,
    rank: t.topic_rank,
    articles: t.news_cluster.flatMap((id): Article[] => {
      const d = byId.get(id);
      const outletId = d && PROVIDER_TO_OUTLET[d.provider];
      if (!d || !outletId) return [];
      return [{
        id: hashId(d.provider_link_page || d.news_id),
        outletId,
        title: d.title,
        link: d.provider_link_page,
        publishedAt: new Date(d.published_at).toISOString(),
        seenAt,
        source: "bigkinds",
      }];
    }),
  }));
}
