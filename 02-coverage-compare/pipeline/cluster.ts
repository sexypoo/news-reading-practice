import type { Article, StoryEvent } from "./types.js";
import { hashId } from "./rss.js";

// 같은 사건 묶기: 제목을 글자 2-gram으로 쪼개 TF-IDF 벡터를 만들고, 코사인 유사도로 평균 연결(average-link)
// 군집화를 한다. 한국어는 띄어쓰기·조사 변화가 많아 단어보다 2-gram이 같은 사건의 제목을 더 잘 잇는다.

// threshold: 같은 사건으로 묶는 기준. topicThreshold: 같은 큰 주제(예: 김정은 방중의 여러 국면)로 묶는 느슨한 기준.
// relatedThreshold: 묶음에 들지 못했지만 사건 제목들의 중심과 이만큼 비슷한 기사를 낸 매체는 "관련 기사 있음"으로 본다.
export const CLUSTER_DEFAULTS = { threshold: 0.15, topicThreshold: 0.08, relatedThreshold: 0.15, minOutlets: 3, maxGapHours: 48 };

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

// 사건이 아닌 기사(일정표, 인사 발령, 부고 등)는 묶기 전에 뺀다.
const NON_EVENT = /^\s*[[【(<]\s*(오늘의\s*)?(주요\s*)?일정|^\s*[[【(<]\s*(인사|부고|게시판|알림|날씨|운세|화보|포토|사진|영상|오늘의\s*주요)\s*[\]】)>]|주요\s*일정\s*[\]】)]/;
export const isNonEvent = (title: string) => NON_EVENT.test(title);

// 화면에 보여 줄 대표 제목에서 말머리([속보], [단독], (종합) 같은 것)를 뗀다.
export function cleanTitle(title: string): string {
  return title
    .replace(/^(\s*[[【<][^\]】>]{1,12}[\]】>]\s*)+/, "")
    .replace(/\s*\((종합|속보|단독|\d보|상보)[^)]*\)\s*$/, "")
    .replace(/\s*\[[^\]]*(Pic|포토|사진)[^\]]*[\]}]\s*$/i, "")
    .trim() || title;
}

function grams(ws: string[]): string[] {
  const out: string[] = [];
  for (const w of ws) for (let i = 0; i + 2 <= w.length; i++) out.push(w.slice(i, i + 2));
  return out;
}

const timeOf = (a: Article) => Date.parse(a.publishedAt ?? a.seenAt);
const DAY = 24 * 3600e3;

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

export function clusterArticles(input: Article[], opts = CLUSTER_DEFAULTS): StoryEvent[] {
  const { threshold, topicThreshold, relatedThreshold, minOutlets, maxGapHours } = opts;
  const articles = input.filter(a => !isNonEvent(a.title));
  const ws = articles.map(a => words(a.title));
  const vecs = tfidf(ws.map(grams));
  const times = articles.map(timeOf);
  const n = articles.length;

  // 임계값 이상인 기사 쌍만 간선으로 남긴다(나머지 유사도는 0으로 본다).
  const sim = new Map<string, number>(); // "i,j" 클러스터 쌍 → 유사도 합
  const key = (i: number, j: number) => (i < j ? `${i},${j}` : `${j},${i}`);
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j < n; j++) {
      // 시각을 모르는 기사(날짜만 있거나 아예 없는 기사)는 시간 차 조건을 건너뛴다.
      const timed = (a: Article) => a.publishedAt && !a.dateOnly;
      const dated = timed(articles[i]) && timed(articles[j]);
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

  const events: (StoryEvent & { topicKey: number; members: number[] })[] = [];
  eventMembers.forEach(idx => {
    const outletIds = [...new Set(idx.map(i => articles[i].outletId))];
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
    // 사건의 시작과 끝은 시각을 아는 기사로 정한다. 날짜만 있는 기사(00:00으로 저장)가 시작을 앞당기지 않도록.
    const timed = sorted.filter(a => a.publishedAt && !a.dateOnly);
    const span = timed.length ? timed : sorted;
    events.push({
      id: hashId(sorted.map(a => a.id).join()),
      topicId: "",
      title: cleanTitle(articles[medoid].title),
      keywords,
      firstAt: new Date(timeOf(span[0])).toISOString(),
      lastAt: new Date(timeOf(span[span.length - 1])).toISOString(),
      outletIds,
      relatedOutletIds: [],
      articles: sorted,
      topicKey: topicOf.get(idx[0])![0],
      members: idx,
    });
  });

  // 같은 주제 묶기: 느슨한 군집화(topicThreshold)에서 같은 묶음이었거나, 흔하지 않은 핵심어를 2개 이상 함께 가진 사건끼리 잇는다.
  // 제목 유사도만으로는 같은 사건의 여러 국면(예: 방중 출발, 회담, 귀국)이 떨어지기 쉬워서다.
  const parent = events.map((_, i) => i);
  const find = (i: number): number => (parent[i] === i ? i : (parent[i] = find(parent[i])));
  const union = (a: number, b: number) => { parent[find(a)] = find(b); };
  const rare = (w: string) => wordDf.get(w)! <= n * TOPIC_MAX_DF;
  for (let i = 0; i < events.length; i++) {
    for (let j = i + 1; j < events.length; j++) {
      const shared = events[i].keywords.filter(w => rare(w) && events[j].keywords.includes(w));
      if (events[i].topicKey === events[j].topicKey || shared.length >= 2) union(i, j);
    }
  }
  const groups = new Map<number, number[]>();
  events.forEach((_, i) => { const r = find(i); groups.set(r, [...(groups.get(r) ?? []), i]); });
  groups.forEach(list => {
    // 주제 id는 그 주제에서 매체가 가장 많은 사건의 id
    const lead = list.reduce((a, b) => (events[b].outletIds.length > events[a].outletIds.length ? b : a));
    const topicOutlets = new Set(list.flatMap(i => events[i].outletIds));
    // 사건 목록에 오르지 못한 작은 묶음의 매체도 느슨한 군집화 기준으로는 같은 주제다.
    list.forEach(i => topicOf.get(events[i].topicKey)!.forEach(k => topicOutlets.add(articles[k].outletId)));
    for (const i of list) {
      events[i].topicId = events[lead].id;
      const related = new Set(topicOutlets);
      // 같은 사건을 다른 표현으로 쓴 기사: 사건 제목들의 중심 벡터와 비슷하고 시간 차가 크지 않은 기사
      const ev = events[i];
      const center: Vec = new Map();
      ev.members.forEach(k => vecs[k].forEach((w, g) => center.set(g, (center.get(g) ?? 0) + w)));
      let norm = 0;
      center.forEach(w => (norm += w * w));
      norm = Math.sqrt(norm) || 1;
      center.forEach((w, g) => center.set(g, w / norm));
      const lo = Date.parse(ev.firstAt) - maxGapHours * 3600e3, hi = Date.parse(ev.lastAt) + maxGapHours * 3600e3;
      articles.forEach((a, k) => {
        if (ev.outletIds.includes(a.outletId) || related.has(a.outletId)) return;
        if (times[k] < lo - DAY || times[k] > hi) return;
        if (cosine(center, vecs[k]) >= relatedThreshold) related.add(a.outletId);
      });
      ev.relatedOutletIds = [...related].filter(o => !ev.outletIds.includes(o));
    }
  });

  return events
    .map(({ topicKey: _k, members: _m, ...e }) => e)
    .sort((a, b) => b.outletIds.length - a.outletIds.length || Date.parse(b.lastAt) - Date.parse(a.lastAt));
}

// 핵심어가 전체 기사의 이 비율보다 자주 나오면 주제를 잇는 근거로 쓰지 않는다("대통령", "국힘" 같은 흔한 말).
const TOPIC_MAX_DF = 0.04;

// 매체별로 수집된 기사의 시간 범위. 날짜만 있는 기사는 그날 하루 전체(단, 수집 시각까지)를 덮는 것으로 본다.
export function outletSpans(articles: Article[]) {
  const spans: Record<string, { from: string; to: string; count: number }> = {};
  for (const a of articles) {
    const t = timeOf(a);
    const start = new Date(t).toISOString();
    const end = new Date(a.dateOnly ? Math.min(t + DAY - 1, Date.parse(a.seenAt)) : t).toISOString();
    const s = (spans[a.outletId] ??= { from: start, to: end, count: 0 });
    if (start < s.from) s.from = start;
    if (end > s.to) s.to = end;
    s.count++;
  }
  return spans;
}
