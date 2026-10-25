// 언론사 RSS에서 헤드라인 후보를 모은다. 제목·언론사·날짜·링크만 저장하고 본문(description)은 버린다.
// 사용법: node scripts/collect-rss.mjs [키워드 ...]
//   키워드를 주면 그 단어가 들어간 제목만 언론사별로 묶어 출력한다.
// 결과: data/candidates/YYYY-MM-DD.json (gitignore, 문제 출제용 작업 파일)
import { readFile, writeFile, mkdir } from "node:fs/promises";

const UA = "Mozilla/5.0"; // 일부 언론사(한겨레)는 낯선 User-Agent를 403으로 막는다.
const feeds = JSON.parse(await readFile(new URL("./feeds.json", import.meta.url), "utf8"));
const keywords = process.argv.slice(2);

const decode = s => s
  .replace(/^<!\[CDATA\[|\]\]>$/g, "")
  .replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&amp;/g, "&").trim();
const tag = (xml, name) => {
  const m = xml.match(new RegExp(`<${name}[^>]*>([\\s\\S]*?)</${name}>`));
  return m ? decode(m[1]) : "";
};
// 추적용 쿼리(utm_*)는 지운다.
const cleanUrl = u => { try { const x = new URL(u); [...x.searchParams.keys()].filter(k => k.startsWith("utm_")).forEach(k => x.searchParams.delete(k)); return x.toString(); } catch { return u; } };
// 모든 날짜를 한국 시간 ISO 문자열로 맞춘다.
const toKST = s => {
  if (!s) return null;
  const d = new Date(s);
  if (Number.isNaN(d.getTime())) return null;
  return new Date(d.getTime() + 9 * 3600e3).toISOString().replace(/\.\d{3}Z$/, "+09:00");
};
// 한겨레 RSS에는 날짜가 없어서 기사 페이지의 article:published_time 메타를 읽는다.
async function pageDate(url) {
  try {
    const html = await (await fetch(url, { headers: { "User-Agent": UA } })).text();
    return html.match(/article:published_time" content="([^"]+)"/)?.[1] ?? null;
  } catch { return null; }
}

const items = [];
for (const f of feeds) {
  try {
    const res = await fetch(f.url, { headers: { "User-Agent": UA } });
    if (!res.ok) { console.warn(`! ${f.outlet}/${f.section}: HTTP ${res.status}`); continue; }
    const xml = await res.text();
    const raw = xml.match(/<item[\s>][\s\S]*?<\/item>/g) ?? [];
    for (const it of raw) {
      items.push({
        outlet: f.outlet,
        section: f.section,
        title: tag(it, "title"),
        date: toKST(tag(it, "pubDate") || tag(it, "dc:date")),
        url: cleanUrl(tag(it, "link")),
      });
    }
    console.log(`✓ ${f.outlet}/${f.section}: ${raw.length}`);
  } catch (e) { console.warn(`! ${f.outlet}/${f.section}: ${e.message}`); }
}

// 섹션이 겹쳐 같은 기사가 두 번 들어온 경우를 지운다.
const seen = new Set();
const unique = items.filter(i => !seen.has(i.url) && seen.add(i.url));

const picked = keywords.length ? unique.filter(i => keywords.some(k => i.title.includes(k))) : unique;
for (const i of picked) if (!i.date) i.date = await pageDate(i.url);

await mkdir(new URL("../data/candidates/", import.meta.url), { recursive: true });
const out = new URL(`../data/candidates/${new Date().toISOString().slice(0, 10)}.json`, import.meta.url);
await writeFile(out, JSON.stringify(picked, null, 2));
console.log(`\n${picked.length}개 후보 → ${out.pathname}`);

if (keywords.length) {
  for (const k of keywords) {
    console.log(`\n## ${k}`);
    for (const i of picked.filter(p => p.title.includes(k))) console.log(`${i.outlet.padEnd(7)} ${i.date ?? "날짜 없음"}  ${i.title}`);
  }
}
