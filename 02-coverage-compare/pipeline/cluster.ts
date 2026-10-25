import type { Article, StoryEvent } from "./types.ts";
import { hashId } from "./rss.ts";

// 같은 사건 묶기: 제목을 글자 2-gram으로 쪼개 TF-IDF 벡터를 만들고, 코사인 유사도로 평균 연결(average-link)
// 군집화를 한다. 한국어는 띄어쓰기·조사 변화가 많아 단어보다 2-gram이 같은 사건의 제목을 더 잘 잇는다.

// threshold: 같은 사건으로 묶는 기준. topicThreshold: 같은 큰 주제(예: 김정은 방중의 여러 국면)로 묶는 느슨한 기준.
export const CLUSTER_DEFAULTS = { threshold: 0.15, topicThreshold: 0.08, minOutlets: 3, maxGapHours: 48 };

// 제목에 자주 쓰는 한자 약칭을 한글로 풀어 다른 매체 제목과 이어지게 한다.
const HANJA: Record<string, string> = {
  北: " 북한 ", 中: " 중국 ", 美: " 미국 ", 日: " 일본 ", 韓: " 한국 ", 與: " 여당 ", 野: " 야당 ",
  李: " 이 ", 尹: " 윤 ", 靑: " 청와대 ", 檢: " 검찰 ", 軍: " 군 ", 前: " 전 ", 現: " 현 ", 總: " 총 ",
};
const TAG = /\[[^\]]*\]|【[^】]*】|<[^>]*>|\((종합|속보|단독|\d보|상보|일문일답|사진|영상|포토|인터뷰)[^)]*\)/g;
const JOSA = /(으로|에서|에게|까지|부터|은|는|이|가|을|를|의|에|과|와|도|로|만)$/;
const STOP = new Set(["종합", "단독", "속보", "사진", "영상", "포토", "뉴스", "기자", "오늘"]);

export function words(title: string): string[] {
  const t = title
    .replace(TAG, " ")
    .replace(/[北中美日韓與野李尹靑檢軍前現總]/g, c => HANJA[c])
    .replace(/[^0-9A-Za-z가-힣]+/g, " ")
    .toLowerCase();
  return t.split(" ").map(w => (w.length > 3 ? w.replace(JOSA, "") : w)).filter(w => w.length >= 2 && !STOP.has(w));
}

function grams(ws: string[]): string[] {
  const out: string[] = [];
  for (const w of ws) for (let i = 0; i + 2 <= w.length; i++) out.push(w.slice(i, i + 2));
  return out;
}

const timeOf = (a: Article) => Date.parse(a.publishedAt ?? a.seenAt);

type Vec = Map<string, number>;

function tfidf(docs: string[][]): Vec[] {
  const df = new Map<string, number>();
  docs.forEach(d => new Set(d).forEach(g => df.set(g, (df.get(g) ?? 0) + 1)));
  const n = docs.length;
  return docs.map(d => {
    const v: Vec = new Map();
    d.forEach(g => v.set(g, (v.get(g) ?? 0) + 1));
    let norm = 0;
    v.forEach((tf, g) => {
      const w = (1 + Math.log(tf)) * Math.log(n / df.get(g)!);
      v.set(g, w);
      norm += w * w;
    });
    norm = Math.sqrt(norm) || 1;
    v.forEach((w, g) => v.set(g, w / norm));
    return v;
  });
}

function cosine(a: Vec, b: Vec): number {
  if (a.size > b.size) [a, b] = [b, a];
  let s = 0;
  a.forEach((w, g) => { const x = b.get(g); if (x) s += w * x; });
  return s;
}

export function clusterArticles(articles: Article[], opts = CLUSTER_DEFAULTS): StoryEvent[] {
  const { threshold, topicThreshold, minOutlets, maxGapHours } = opts;
  const ws = articles.map(a => words(a.title));
  const vecs = tfidf(ws.map(grams));
  const times = articles.map(timeOf);
  const n = articles.length;

  // 임계값 이상인 기사 쌍만 간선으로 남긴다(나머지 유사도는 0으로 본다).
  const sim = new Map<string, number>(); // "i,j" 클러스터 쌍 → 유사도 합
  const key = (i: number, j: number) => (i < j ? `${i},${j}` : `${j},${i}`);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      // 날짜가 없는 기사(한겨레 피드 등)는 시간 차 조건을 건너뛴다.
      const dated = articles[i].publishedAt && articles[j].publishedAt;
      if (dated && Math.abs(times[i] - times[j]) > maxGapHours * 3600e3) continue;
      const s = cosine(vecs[i], vecs[j]);
      if (s >= topicThreshold) sim.set(key(i, j), s);
    }
  }

  // 평균 연결 군집화: 평균 유사도가 가장 높은 두 묶음을 임계값 아래로 떨어질 때까지 합친다.
  // threshold에서 멈춘 상태를 사건으로 저장해 두고, topicThreshold까지 더 합쳐 주제를 만든다.
  const members = new Map<number, number[]>(Array.from({ length: n }, (_, i) => [i, [i]]));
  let eventMembers: number[][] | null = null;
  for (;;) {
    let best = -1, bi = -1, bj = -1;
    sim.forEach((sum, k) => {
      const [i, j] = k.split(",").map(Number);
      const avg = sum / (members.get(i)!.length * members.get(j)!.length);
      if (avg > best) { best = avg; bi = i; bj = j; }
    });
    if (best < threshold && !eventMembers) eventMembers = [...members.values()].map(m => [...m]);
    if (best < topicThreshold) break;
    // bj를 bi에 합치고, bj와 이어져 있던 간선 합을 bi 쪽으로 옮긴다.
    const moved: [number, number][] = [];
    sim.forEach((sum, k) => {
      const [i, j] = k.split(",").map(Number);
      if (i === bj || j === bj) { moved.push([i === bj ? j : i, sum]); sim.delete(k); }
    });
    for (const [other, sum] of moved) {
      if (other === bi) continue;
      const k = key(bi, other);
      sim.set(k, (sim.get(k) ?? 0) + sum);
    }
    members.get(bi)!.push(...members.get(bj)!);
    members.delete(bj);
  }

  const wordDf = new Map<string, number>();
  ws.forEach(w => new Set(w).forEach(x => wordDf.set(x, (wordDf.get(x) ?? 0) + 1)));

  eventMembers ??= [...members.values()];
  const topicOf = new Map<number, number[]>();
  members.forEach(m => m.forEach(i => topicOf.set(i, m)));

  const events: StoryEvent[] = [];
  eventMembers.forEach(idx => {
    const outletIds = [...new Set(idx.map(i => articles[i].outletId))];
    const topicOutlets = new Set(topicOf.get(idx[0])!.map(i => articles[i].outletId));
    if (outletIds.length < minOutlets) return;
    // 대표 제목: 묶음 안 다른 기사들과 평균 유사도가 가장 높은 제목(메도이드)
    let medoid = idx[0], bestAvg = -1;
    for (const i of idx) {
      const avg = idx.reduce((s, j) => s + (i === j ? 0 : cosine(vecs[i], vecs[j])), 0);
      if (avg > bestAvg) { bestAvg = avg; medoid = i; }
    }
    const count = new Map<string, number>();
    idx.forEach(i => new Set(ws[i]).forEach(w => count.set(w, (count.get(w) ?? 0) + 1)));
    const keywords = [...count]
      .filter(([, c]) => c >= Math.max(2, idx.length * 0.3))
      .map(([w, c]) => [w, c * Math.log(n / wordDf.get(w)!)] as const)
      .sort((a, b) => b[1] - a[1])
      .slice(0, 4)
      .map(([w]) => w);
    const sorted = idx.map(i => articles[i]).sort((a, b) => timeOf(a) - timeOf(b));
    events.push({
      id: hashId(sorted.map(a => a.id).join()),
      title: articles[medoid].title,
      keywords,
      firstAt: new Date(timeOf(sorted[0])).toISOString(),
      lastAt: new Date(timeOf(sorted[sorted.length - 1])).toISOString(),
      outletIds,
      relatedOutletIds: [...topicOutlets].filter(o => !outletIds.includes(o)),
      articles: sorted,
    });
  });
  return events.sort((a, b) => b.outletIds.length - a.outletIds.length || Date.parse(b.lastAt) - Date.parse(a.lastAt));
}

export function outletSpans(articles: Article[]) {
  const spans: Record<string, { from: string; to: string; count: number }> = {};
  for (const a of articles) {
    const t = new Date(timeOf(a)).toISOString();
    const s = (spans[a.outletId] ??= { from: t, to: t, count: 0 });
    if (t < s.from) s.from = t;
    if (t > s.to) s.to = t;
    s.count++;
  }
  return spans;
}
