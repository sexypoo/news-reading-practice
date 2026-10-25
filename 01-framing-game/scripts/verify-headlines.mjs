// rounds.json의 모든 헤드라인이 실제 원문 페이지 제목과 일치하는지 확인한다.
// 사용법: node scripts/verify-headlines.mjs
import { readFile } from "node:fs/promises";

const { rounds } = JSON.parse(await readFile(new URL("../src/data/rounds.json", import.meta.url), "utf8"));
const all = rounds.flatMap(r => [r.pair.L, r.pair.R, ...r.others]);
// 따옴표 모양, 공백, 말줄임표 표기 차이는 무시하고 비교한다.
const norm = s => s.normalize("NFKC")
  .replace(/&quot;|&#34;/g, '"').replace(/&#39;|&apos;/g, "'").replace(/&amp;/g, "&")
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/[“”"]/g, '"').replace(/[‘’']/g, "'").replace(/…|\.{3}/g, "…").replace(/[•·]/g, "·")
  .replace(/\s+/g, "");

let bad = 0;
for (const h of all) {
  let pageTitles = [];
  try {
    const html = await (await fetch(h.url, { headers: { "User-Agent": "Mozilla/5.0" } })).text();
    pageTitles = [
      html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]*)"/)?.[1],
      html.match(/<title[^>]*>([^<]*)<\/title>/)?.[1],
    ].filter(Boolean);
  } catch { pageTitles = []; }
  const ok = pageTitles.some(t => norm(t).includes(norm(h.title)));
  if (!ok) bad++;
  console.log(`${ok ? "✓" : "✗"} ${h.outlet.padEnd(7)} ${h.title}${ok ? "" : `\n    페이지 제목: ${pageTitles[0] ?? "(못 읽음)"}`}`);
}
console.log(`\n${all.length - bad}/${all.length} 일치`);
process.exit(bad ? 1 : 0);
