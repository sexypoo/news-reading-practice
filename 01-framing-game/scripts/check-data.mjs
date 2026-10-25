// 문제 데이터의 일관성과 공정성(진보·보수 균형)을 점검한다. 사용법: npm run check:data
import { readFile } from "node:fs/promises";

const read = p => readFile(new URL(p, import.meta.url), "utf8").then(JSON.parse);
const { rounds } = await read("../src/data/rounds.json");
const { outlets } = await read("../src/data/outlets.json");
const lean = Object.fromEntries(outlets.map(o => [o.id, o.lean]));
const TECHS = ["number", "contrast", "repeat", "motive", "evaluation", "intensifier", "angle", "metaphor", "label", "quote", "verb", "causal"];

const errors = [];
const tally = { L: { frames: 0, techs: 0 }, R: { frames: 0, techs: 0 } };
for (const r of rounds) {
  for (const side of ["L", "R"]) {
    const h = r.pair[side];
    const l = lean[h.outlet];
    if (l == null) errors.push(`${r.id}: ${h.outlet}는 성향 출처가 없어 문제 짝으로 쓸 수 없음`);
    else if ((side === "L") !== (l < 0)) errors.push(`${r.id}: ${side} 자리에 ${h.outlet}(lean ${l})`);
    tally[side].frames += h.frames.length;
    tally[side].techs += new Set(h.frames.map(f => f.tech)).size;
  }
  for (const h of [r.pair.L, r.pair.R, ...r.others]) {
    if (!(h.outlet in lean)) errors.push(`${r.id}: 모르는 언론사 ${h.outlet}`);
    if (!/^https?:\/\//.test(h.url)) errors.push(`${r.id}: 링크 없음 — ${h.title}`);
    if (!h.date) errors.push(`${r.id}: 날짜 없음 — ${h.title}`);
    for (const f of h.frames) {
      if (!h.title.includes(f.text)) errors.push(`${r.id}: 제목에 없는 프레임 "${f.text}"`);
      if (!TECHS.includes(f.tech)) errors.push(`${r.id}: 모르는 기법 ${f.tech}`);
    }
  }
}

console.log(`문제 ${rounds.length}개 · 짝마다 진보 1 + 보수 1`);
console.log(`프레임 단서 수   진보 ${tally.L.frames} / 보수 ${tally.R.frames}`);
console.log(`기법 종류 합계   진보 ${tally.L.techs} / 보수 ${tally.R.techs}`);
if (tally.L.techs !== tally.R.techs) errors.push(`기법 강도 불균형: 진보 ${tally.L.techs} vs 보수 ${tally.R.techs}`);
if (errors.length) { console.error("\n" + errors.map(e => "✗ " + e).join("\n")); process.exit(1); }
console.log("✓ 이상 없음");
