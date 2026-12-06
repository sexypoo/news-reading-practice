import { XMLParser } from "fast-xml-parser";
import type { Article } from "./types.js";
import type { Feed } from "./feeds.js";
import { fetchMbc } from "./mbc.js";

const parser = new XMLParser({ ignoreAttributes: true, processEntities: true, htmlEntities: true, trimValues: true });

const NAMED: Record<string, string> = {
  hellip: "…", middot: "·", lsquo: "‘", rsquo: "’", ldquo: "“", rdquo: "”", quot: '"', apos: "'",
  amp: "&", lt: "<", gt: ">", nbsp: " ", hearts: "♥", bull: "•", ndash: "–", mdash: "—",
};

// 일부 피드는 엔티티를 두 번 이스케이프하거나 '&'를 빠뜨린다(예: "회담hellip;").
export function cleanText(s: unknown): string {
  let t = String(s ?? "");
  for (let i = 0; i < 2; i++) {
    t = t
      .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
      .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
      .replace(/&?(hellip|middot|lsquo|rsquo|ldquo|rdquo|quot|apos|amp|lt|gt|nbsp|hearts|bull|ndash|mdash);/g, (_, n) => NAMED[n]);
  }
  return t.replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
}

export function cleanLink(s: unknown): string {
  const raw = cleanText(s).replace(/&ref=rss$/, "");
  try {
    const u = new URL(raw);
    [...u.searchParams.keys()].filter(k => k.startsWith("utm_") || k === "ref").forEach(k => u.searchParams.delete(k));
    return u.toString();
  } catch {
    return raw;
  }
}

// RFC 822(pubDate), ISO 8601(dc:date), 시간대 없는 "YYYY-MM-DD HH:mm:ss"(한국 시각으로 본다)를 받는다.
export function parseDate(s: unknown): string | null {
  const t = cleanText(s);
  if (!t) return null;
  let d: Date;
  if (/^\d{4}-\d{2}-\d{2}[ T]\d{2}:\d{2}(:\d{2})?$/.test(t)) d = new Date(t.replace(" ", "T") + "+09:00");
  else d = new Date(t.replace(/^(\w{3}),(\d)/, "$1, $2"));
  return Number.isNaN(d.getTime()) ? null : d.toISOString();
}

export function hashId(s: string): string {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0).toString(36);
}

export function parseFeed(xml: string, outletId: string, seenAt: string): Article[] {
  const doc = parser.parse(xml);
  const items = doc?.rss?.channel?.item ?? [];
  return (Array.isArray(items) ? items : [items]).flatMap((it: Record<string, unknown>) => {
    const title = cleanText(it.title);
    const link = cleanLink(it.link ?? it.guid);
    if (!title || !link.startsWith("http")) return [];
    // 국민일보 피드처럼 지면 발행일을 미리 적어 미래 시각이 오는 경우가 있어, 수집 시각보다 1시간 넘게 뒤면 버린다.
    let date = parseDate(it.pubDate ?? it["dc:date"]);
    if (date && Date.parse(date) - Date.parse(seenAt) > 3600e3) date = null;
    // 한겨레 피드는 날짜가 없다. 설명 속 사진 주소(…/2026/1025/…)에 있는 날짜를 일 단위로 쓴다.
    const img = date ? null : /\/(20\d\d)\/(\d\d)(\d\d)\//.exec(String(it.description ?? ""));
    const publishedAt = date ?? (img ? new Date(`${img[1]}-${img[2]}-${img[3]}T00:00:00+09:00`).toISOString() : null);
    return [{
      id: hashId(link),
      outletId,
      title,
      link,
      publishedAt,
      ...(img ? { dateOnly: true } : {}),
      seenAt,
      source: "rss" as const,
    }];
  });
}

export async function fetchFeed(feed: Feed, seenAt: string, timeoutMs = 15000) {
  const res = await fetch(feed.url, {
    headers: { "user-agent": "Mozilla/5.0 (coverage-compare; student portfolio; RSS reader)" },
    signal: AbortSignal.timeout(timeoutMs),
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return parseFeed(await res.text(), feed.outletId, seenAt);
}

export async function fetchAll(feeds: Feed[], seenAt = new Date().toISOString()) {
  const results = await Promise.allSettled(feeds.map(f => (f.kind === "mbc" ? fetchMbc(seenAt) : fetchFeed(f, seenAt))));
  const report = results.map((r, i) => ({
    outletId: feeds[i].outletId,
    url: feeds[i].url,
    ok: r.status === "fulfilled",
    items: r.status === "fulfilled" ? r.value.length : 0,
    ...(r.status === "rejected" ? { error: String(r.reason?.message ?? r.reason) } : {}),
  }));
  const articles = results.flatMap(r => (r.status === "fulfilled" ? r.value : []));
  return { articles, report };
}
