// 수집 대상 RSS (정치 섹션). 2026-10-25에 하나씩 열어 보고 항목이 나오는 주소만 남겼다.
// MBC는 RSS가 없어 정치 섹션의 공개 JSON 목록을 읽는다(pipeline/mbc.ts).
// 공식 정치 RSS를 찾지 못했거나 막힌 곳(중앙일보, 한국일보, 문화일보, KBS, YTN, 뉴스1, 매일경제, 채널A 등)은
// 빠져 있다. 이 공백은 "보도하지 않음"과 구분해서 화면에 따로 표시한다.

export type Feed = { outletId: string; url: string; kind?: "mbc" };

export const FEEDS: Feed[] = [
  { outletId: "chosun", url: "https://www.chosun.com/arc/outboundfeeds/rss/category/politics/?outputType=xml" },
  { outletId: "donga", url: "https://rss.donga.com/politics.xml" },
  { outletId: "hani", url: "https://www.hani.co.kr/rss/politics/" },
  { outletId: "khan", url: "https://www.khan.co.kr/rss/rssdata/politic_news.xml" },
  { outletId: "kmib", url: "https://www.kmib.co.kr/rss/data/kmibPolRss.xml" },
  { outletId: "segye", url: "https://www.segye.com/Articles/RSSList/segye_politic.xml" },
  { outletId: "seoul", url: "https://www.seoul.co.kr/xml/rss/rss_politics.xml" },
  { outletId: "hankyung", url: "https://www.hankyung.com/feed/politics" },
  { outletId: "yna", url: "https://www.yna.co.kr/rss/politics.xml" },
  { outletId: "newsis", url: "https://newsis.com/RSS/politics.xml" },
  { outletId: "sbs", url: "https://news.sbs.co.kr/news/SectionRssFeed.do?sectionId=01" },
  { outletId: "jtbc", url: "https://news-ex.jtbc.co.kr/v1/get/rss/section/politics" },
  { outletId: "mbc", url: "https://imnews.imbc.com/news/2026/politics/", kind: "mbc" },
  { outletId: "yonhaptv", url: "http://www.yonhapnewstv.co.kr/category/news/politics/feed/" },
  { outletId: "mbn", url: "https://www.mbn.co.kr/rss/politics/" },
  { outletId: "tvchosun", url: "https://news.tvchosun.com/site/data/rss/politics.xml" },
  { outletId: "ohmynews", url: "http://rss.ohmynews.com/rss/politics.xml" },
  { outletId: "pressian", url: "https://www.pressian.com/api/v3/site/rss/section/65" },
  { outletId: "mediatoday", url: "https://www.mediatoday.co.kr/rss/allArticle.xml" },
];
