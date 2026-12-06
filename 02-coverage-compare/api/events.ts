// Vercel Function: GET /api/events
// 언론사 RSS를 지금 받아 사건 묶음을 만들어 돌려준다(스냅샷과 같은 형식). API 키는 쓰지 않는다.
// 같은 결과를 CDN에 30분 캐시하므로, 30분 안에 다시 부르면 캐시된 묶음이 온다.
// import 경로는 Node ESM 규칙대로 .js 확장자로 쓴다(Vercel이 .ts를 .js로 컴파일한 뒤에도 맞는 경로).
import { FEEDS } from "../pipeline/feeds.js";
import { fetchAll } from "../pipeline/rss.js";
import { buildEventsFile } from "../pipeline/build.js";

export async function GET() {
  try {
    const now = new Date().toISOString();
    const { articles, report } = await fetchAll(FEEDS, now);
    const body = buildEventsFile(articles, report, now);
    if (!body) {
      return Response.json(
        { error: "모든 피드에서 기사를 받지 못했습니다.", feeds: report },
        { status: 502, headers: { "cache-control": "no-store" } },
      );
    }
    return Response.json(body, {
      headers: { "cache-control": "public, s-maxage=1800, stale-while-revalidate=3600" },
    });
  } catch (err) {
    return Response.json(
      { error: "사건 묶음을 만드는 중 오류가 났습니다.", detail: String((err as Error)?.message ?? err) },
      { status: 500, headers: { "cache-control": "no-store" } },
    );
  }
}
