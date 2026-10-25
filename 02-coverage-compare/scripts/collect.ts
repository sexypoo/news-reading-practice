// 사용법
//   npm run collect            RSS를 새로 받아 data/articles.json에 쌓고, 사건 묶음 data/events.json을 다시 만든다.
//   npm run collect -- --offline   새로 받지 않고 쌓아 둔 기사로 묶음만 다시 만든다(임계값 조정할 때).
//   --threshold=0.15 --hours=72   유사도 임계값과 보관 기간(시간)을 바꾼다.
//   npm run collect -- --bigkinds   (.env.local에 BIGKINDS_API_KEY가 있을 때) 빅카인즈 '오늘의 이슈' 묶음을 그대로 사건으로 쓴다.
import { readFile, writeFile } from "node:fs/promises";
import { FEEDS } from "../pipeline/feeds.ts";
import { fetchAll } from "../pipeline/rss.ts";
import { clusterArticles, outletSpans, CLUSTER_DEFAULTS } from "../pipeline/cluster.ts";
import { fetchIssues } from "../pipeline/bigkinds.ts";
import type { Article, EventsFile, StoryEvent } from "../pipeline/types.ts";

const args = Object.fromEntries(process.argv.slice(2).map(a => a.replace(/^--/, "").split("=")));
const offline = "offline" in args;
const threshold = Number(args.threshold ?? CLUSTER_DEFAULTS.threshold);
const keepHours = Number(args.hours ?? 72);

const ARTICLES = new URL("../data/articles.json", import.meta.url);
const EVENTS = new URL("../data/events.json", import.meta.url);

const readJson = async <T>(u: URL, fallback: T): Promise<T> => {
  try { return JSON.parse(await readFile(u, "utf8")); } catch { return fallback; }
};

const stored = await readJson<{ articles: Article[]; feeds?: EventsFile["feeds"] }>(ARTICLES, { articles: [] });
const now = new Date().toISOString();
let feeds = stored.feeds ?? [];
const byId = new Map(stored.articles.map(a => [a.id, a]));

if (!offline) {
  const { articles, report } = await fetchAll(FEEDS, now);
  feeds = report;
  // 이미 있는 기사는 처음 본 시각(seenAt)을 유지한다.
  for (const a of articles) if (!byId.has(a.id)) byId.set(a.id, a);
  for (const r of report) console.log(`${r.ok ? "ok  " : "FAIL"} ${r.outletId.padEnd(10)} ${String(r.items).padStart(4)} ${r.error ?? ""}`);
}

const latest = Math.max(...[...byId.values()].map(a => Date.parse(a.publishedAt ?? a.seenAt)));
const from = latest - keepHours * 3600e3;
const kept = [...byId.values()]
  .filter(a => Date.parse(a.publishedAt ?? a.seenAt) >= from)
  .sort((a, b) => a.outletId.localeCompare(b.outletId) || a.id.localeCompare(b.id));

const opts = { ...CLUSTER_DEFAULTS, threshold };
let events: StoryEvent[];
if ("bigkinds" in args) {
  const key = process.env.BIGKINDS_API_KEY;
  if (!key) throw new Error("BIGKINDS_API_KEY가 없습니다. .env.local에 넣어 주세요.");
  const issues = await fetchIssues(key, now.slice(0, 10), now);
  events = issues.flatMap(({ topic, articles }) => {
    const outletIds = [...new Set(articles.map(a => a.outletId))];
    if (outletIds.length < opts.minOutlets) return [];
    const ts = articles.map(a => a.publishedAt!).sort();
    return [{ id: `bk-${topic}`, title: topic, keywords: [], firstAt: ts[0], lastAt: ts[ts.length - 1], outletIds, relatedOutletIds: [], articles }];
  });
  for (const e of events) for (const a of e.articles) if (!byId.has(a.id)) kept.push(a);
} else {
  events = clusterArticles(kept, opts);
}

const out: EventsFile = {
  generatedAt: now,
  window: { from: new Date(from).toISOString(), to: new Date(latest).toISOString() },
  method: {
    similarity: "bigkinds" in args ? "빅카인즈 오늘의 이슈(issue_ranking) 묶음" : "제목 글자 2-gram TF-IDF 코사인 유사도, 평균 연결 군집화",
    ...opts,
  },
  feeds,
  articleCount: kept.length,
  outletSpans: outletSpans(kept),
  events,
};

await writeFile(ARTICLES, JSON.stringify({ updatedAt: now, feeds, articles: kept }, null, 1) + "\n");
await writeFile(EVENTS, JSON.stringify(out, null, 1) + "\n");
console.log(`기사 ${kept.length}건 → 사건 ${events.length}개 (매체 ${opts.minOutlets}곳 이상, 임계값 ${threshold})`);
