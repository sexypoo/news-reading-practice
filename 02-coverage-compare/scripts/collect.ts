// 사용법
//   npm run collect                 RSS를 새로 받아 data/articles.json에 쌓고, 사건 묶음 data/events.json을 다시 만든다.
//   npm run collect -- --offline    새로 받지 않고 쌓아 둔 기사로 묶음만 다시 만든다(임계값 조정할 때).
//   --threshold=0.15 --hours=72     유사도 임계값과 보관 기간(시간)을 바꾼다.
//   npm run collect -- --bigkinds   (.env.local에 BIGKINDS_API_KEY가 있을 때) 빅카인즈 '오늘의 이슈' 묶음을 그대로 사건으로 쓴다.
//
// 새 기사가 하나도 없으면 파일을 건드리지 않는다(자동 수집이 빈 커밋을 만들지 않도록).
// 모든 피드가 실패하면 종료 코드 1로 끝난다.
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import { FEEDS } from "../pipeline/feeds.js";
import { fetchAll } from "../pipeline/rss.js";
import { CLUSTER_DEFAULTS } from "../pipeline/cluster.js";
import { buildEventsFile } from "../pipeline/build.js";
import { fetchIssues } from "../pipeline/bigkinds.js";
import type { Article, EventsFile } from "../pipeline/types.js";

if (existsSync(".env.local")) process.loadEnvFile(".env.local");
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
  for (const r of report) console.log(`${r.ok ? "ok  " : "FAIL"} ${r.outletId.padEnd(10)} ${String(r.items).padStart(4)} ${r.error ?? ""}`);
  if (!report.some(r => r.ok && r.items > 0)) {
    console.error("모든 피드에서 기사를 받지 못해 파일을 바꾸지 않습니다.");
    process.exit(1);
  }
  // 이미 있는 기사는 처음 본 시각(seenAt)을 유지한다.
  const added = articles.filter(a => !byId.has(a.id));
  if (added.length === 0) {
    console.log("새 기사가 없어 파일을 바꾸지 않습니다.");
    process.exit(0);
  }
  for (const a of added) byId.set(a.id, a);
  feeds = report;
  console.log(`새 기사 ${added.length}건`);
}

const out = buildEventsFile([...byId.values()], feeds, now, { threshold, keepHours });
if (!out) {
  console.error("쌓인 기사가 없습니다. 먼저 --offline 없이 수집하세요.");
  process.exit(1);
}

if ("bigkinds" in args) {
  const key = process.env.BIGKINDS_API_KEY;
  if (!key) throw new Error("BIGKINDS_API_KEY가 없습니다. .env.local에 넣어 주세요.");
  const issues = await fetchIssues(key, now.slice(0, 10), now);
  out.method.similarity = "빅카인즈 오늘의 이슈(issue_ranking) 묶음";
  out.events = issues.flatMap(({ topic, articles }) => {
    const outletIds = [...new Set(articles.map(a => a.outletId))];
    if (outletIds.length < out.method.minOutlets) return [];
    const ts = articles.map(a => a.publishedAt!).sort();
    const id = `bk-${topic}`;
    return [{ id, topicId: id, title: topic, keywords: [], firstAt: ts[0], lastAt: ts[ts.length - 1], outletIds, relatedOutletIds: [], articles }];
  });
}

// 보관 기간 안의 기사만 남긴다(본문 없이 제목, 매체, 날짜, 링크).
const from = Date.parse(out.window.from);
const kept = [...byId.values()]
  .filter(a => Date.parse(a.publishedAt ?? a.seenAt) >= from)
  .sort((a, b) => a.outletId.localeCompare(b.outletId) || a.id.localeCompare(b.id));

await writeFile(ARTICLES, JSON.stringify({ updatedAt: now, feeds, articles: kept }, null, 1) + "\n");
await writeFile(EVENTS, JSON.stringify(out, null, 1) + "\n");
console.log(`기사 ${out.articleCount}건 → 사건 ${out.events.length}개 (매체 ${out.method.minOutlets}곳 이상, 임계값 ${threshold})`);
