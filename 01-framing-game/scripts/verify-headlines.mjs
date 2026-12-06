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

const titlesOf = html => [
  html.match(/<meta[^>]+property="og:title"[^>]+content="([^"]*)"/)?.[1],
  html.match(/<title[^>]*>([^<]*)<\/title>/)?.[1],
].filter(Boolean);

// 페이지를 못 읽으면 이유를 남긴다. 차단을 우회하지는 않는다.
async function read(url) {
  try {
    const res = await fetch(url, { headers: { "User-Agent": "Mozilla/5.0" }, signal: AbortSignal.timeout(15000) });
    const titles = titlesOf(await res.text());
    if (res.ok && titles.length) return { titles };
    return {
      titles: [],
      why: res.ok ? "제목 태그 없음, 봇 차단 페이지일 수 있음" : `HTTP ${res.status}${[401, 403, 429].includes(res.status) ? ", 봇 차단으로 보임" : ""}`,
    };
  } catch (e) { return { titles: [], why: `요청 실패(${e.name})` }; }
}

let mismatch = 0, unread = 0;
for (const h of all) {
  const { titles, why } = await read(h.url);
  if (!titles.length) {
    unread++;
    console.log(`? ${h.outlet.padEnd(7)} ${h.title}\n    못 읽음: ${why}`);
    continue;
  }
  const ok = titles.some(t => norm(t).includes(norm(h.title)));
  if (!ok) mismatch++;
  console.log(`${ok ? "✓" : "✗"} ${h.outlet.padEnd(7)} ${h.title}${ok ? "" : `\n    페이지 제목: ${titles[0]}`}`);
}
console.log(`\n${all.length}개 중 일치 ${all.length - mismatch - unread}, 불일치 ${mismatch}, 못 읽음 ${unread}`);
if (unread) console.log("못 읽은 페이지는 브라우저로 열어 직접 확인하세요. 제목이 틀렸다는 뜻은 아닙니다.");
process.exit(mismatch ? 1 : unread ? 2 : 0);
