import type { Article } from "./types.ts";
import { cleanText, hashId } from "./rss.ts";

// MBC는 정치 RSS가 없다. 대신 정치 섹션 페이지가 쓰는 공개 JSON을 읽는다(robots.txt 허용 경로).
// 1) /news/{연도}/politics/cal_data.js 에서 날짜별 목록 id를 찾고
// 2) /news/{연도}/politics/{id}_{DataId}.js 에서 그날 기사 목록(제목, 링크, 날짜)을 받는다.
// 날짜만 있고 시각은 없어서 dateOnly로 표시한다. 설명(Description)은 저장하지 않는다.

const UA = { "user-agent": "Mozilla/5.0 (coverage-compare; student portfolio)" };
const getJson = async (url: string) => {
  const res = await fetch(url, { headers: UA, signal: AbortSignal.timeout(15000) });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return JSON.parse((await res.text()).replace(/^﻿/, ""));
};

type Cal = { DataId: string; DateList: { Day: string; CurrentID: string }[] };
type Item = { Title: string; Link: string; StartDate: string };

export async function fetchMbc(seenAt: string, days = 3): Promise<Article[]> {
  const year = new Date(seenAt).getFullYear();
  const base = `https://imnews.imbc.com/news/${year}/politics/`;
  const cal: Cal = await getJson(base + "cal_data.js");
  const recent = cal.DateList.slice(-days);
  const lists = await Promise.all(recent.map(d => getJson(`${base}${d.CurrentID}_${cal.DataId}.js`)));
  return lists.flatMap(j => (j.Data as { List: Item[] }[]).flatMap(p => p.List)).flatMap(it => {
    const title = cleanText(it.Title);
    if (!title || !it.Link?.startsWith("http")) return [];
    return [{
      id: hashId(it.Link),
      outletId: "mbc",
      title,
      link: it.Link,
      publishedAt: new Date(`${it.StartDate}T00:00:00+09:00`).toISOString(),
      dateOnly: true,
      seenAt,
      source: "rss" as const,
    }];
  });
}
