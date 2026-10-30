import { SELF_NAME, SIDE_NAME, SIDES, leanLabel, selfToScale, type DietResult } from "./score";
import { GROUPS, type SelfLean } from "./types";

/**
 * 공유용 이미지(1080×1350). 매체 이름은 넣지 않고 집계 숫자만 그린다.
 * 받는 사람의 테마와 무관하게 늘 라이트 색으로 그린다.
 */
const C = {
  paper: "#f2f3f7", surface: "#ffffff", ink: "#181a28", muted: "#5b5f76", line: "#d8dae5", soft: "#e8e9f1",
  l2: "#5b3fc4", l1: "#9d8be3", c0: "#8a8d9e", r1: "#e2b46a", r2: "#b46e10", marker: "#ffe066",
};
const DISPLAY = '"Gowun Batang", "AppleMyungjo", serif';
const BODY = '"IBM Plex Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif';
const MONO = '"IBM Plex Mono", ui-monospace, Menlo, monospace';

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

export async function drawShareImage(r: DietResult, self: SelfLean | null, draft: boolean, site: string): Promise<HTMLCanvasElement> {
  await document.fonts?.ready;
  const W = 1080, H = 1350, P = 80;
  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H);

  // 머리
  ctx.fillStyle = C.muted;
  ctx.font = `500 26px ${MONO}`;
  ctx.fillText("NEWS DIET · 내 뉴스 식단 진단", P, P + 20);
  ctx.fillStyle = C.ink;
  ctx.font = `700 68px ${DISPLAY}`;
  ctx.fillText(r.avgLean === null ? "성향을 말할 수 없는 식단" : `내 식단은 ${leanLabel(r.avgLean)} 쪽`, P, P + 120);

  // 스펙트럼 트랙
  const tx = P + 10, tw = W - 2 * P - 20, ty = 300;
  const g = ctx.createLinearGradient(tx, 0, tx + tw, 0);
  [[0, C.l2], [0.3, C.l1], [0.5, C.c0], [0.7, C.r1], [1, C.r2]].forEach(([o, c]) => g.addColorStop(o as number, c as string));
  ctx.fillStyle = g;
  roundRect(ctx, tx - 10, ty, tw + 20, 14, 7);
  ctx.fill();
  const px = (v: number) => tx + ((v + 1) / 2) * tw; // 식단 척도 −1~+1
  const pin = (v: number, dashed: boolean) => {
    ctx.save();
    ctx.lineWidth = 6;
    ctx.strokeStyle = dashed ? C.muted : C.ink;
    ctx.fillStyle = dashed ? "transparent" : C.surface;
    if (dashed) ctx.setLineDash([10, 8]);
    roundRect(ctx, px(v) - 18, ty - 24, 36, 62, 18);
    if (!dashed) ctx.fill();
    ctx.stroke();
    ctx.restore();
  };
  if (self !== null) pin(selfToScale(self), true);
  if (r.avgLean !== null) pin(r.avgLean, false);
  ctx.font = `500 24px ${MONO}`;
  ctx.fillStyle = C.muted;
  ctx.fillText("진보", tx - 10, ty + 80);
  ctx.textAlign = "center";
  ctx.fillText("중도", tx + tw / 2, ty + 80);
  ctx.textAlign = "right";
  ctx.fillText("보수", tx + tw + 10, ty + 80);
  ctx.textAlign = "left";
  ctx.font = `400 26px ${BODY}`;
  ctx.fillStyle = C.ink;
  const legend = [`━ 실제 식단${r.avgLean === null ? " (계산 불가)" : ""}`, self === null ? "" : `┅ 내가 생각하는 나: ${SELF_NAME[self]}`].filter(Boolean).join("     ");
  ctx.fillText(legend, P, ty + 130);

  // 점수 4칸
  const stats: [string, string][] = [
    ["성향 균형", r.balance === null ? "–" : `${r.balance}`],
    ["매체 다양성", r.variety === null ? "–" : `${r.variety}`],
    ["실질 매체 수", r.effectiveSources ? r.effectiveSources.toFixed(1) : "–"],
    ["출처 불명", `${Math.round(r.unclearShare * 100)}%`],
  ];
  const bw = (W - 2 * P - 3 * 20) / 4, by = 500;
  stats.forEach(([label, v], i) => {
    const x = P + i * (bw + 20);
    ctx.fillStyle = C.surface;
    roundRect(ctx, x, by, bw, 160, 16);
    ctx.fill();
    ctx.fillStyle = C.muted;
    ctx.font = `500 24px ${BODY}`;
    ctx.fillText(label, x + 22, by + 46);
    ctx.fillStyle = C.ink;
    ctx.font = `500 64px ${MONO}`;
    ctx.fillText(v, x + 22, by + 128);
  });

  // 막대 두 개
  const bar = (y: number, title: string, parts: { w: number; c: string; label: string }[]) => {
    ctx.fillStyle = C.muted;
    ctx.font = `500 24px ${MONO}`;
    ctx.fillText(title, P, y);
    const total = parts.reduce((a, p) => a + p.w, 0) || 1;
    let x = P;
    const bwid = W - 2 * P;
    ctx.save();
    roundRect(ctx, P, y + 18, bwid, 30, 8);
    ctx.clip();
    ctx.fillStyle = C.soft;
    ctx.fillRect(P, y + 18, bwid, 30);
    for (const p of parts) {
      const w = (p.w / total) * bwid;
      ctx.fillStyle = p.c;
      ctx.fillRect(x, y + 18, w, 30);
      x += w;
    }
    ctx.restore();
    ctx.font = `400 24px ${BODY}`;
    ctx.fillStyle = C.ink;
    const text = parts.filter((p) => p.w > 0).map((p) => `${p.label} ${Math.round((p.w / total) * 100)}%`).join("  ·  ");
    ctx.fillText(text, P, y + 90, W - 2 * P);
  };
  const sideColor = { L: C.l2, C: C.c0, R: C.r2 };
  bar(760, "성향 (전체 식단 기준)", [
    ...SIDES.map((s) => ({ w: r.sideShare[s] * r.ratedWeight, c: sideColor[s], label: SIDE_NAME[s] })),
    { w: r.total - r.ratedWeight, c: C.line, label: "계산 제외" },
  ]);
  const shades = ["#181a28", "#3a3d52", "#5b5f76", "#7e8296", "#a3a6b6", "#c5c7d3"];
  bar(920, "매체 종류", GROUPS.map((gname, i) => ({ w: r.groupWeight[gname], c: shades[i], label: gname })));

  // 꼬리
  ctx.fillStyle = C.muted;
  ctx.font = `400 23px ${BODY}`;
  const foot = [
    `성향 판단 가능 ${Math.round(r.coverage * 100)}% · 성향 위치는 근거 있는 언론사만으로 계산`,
    draft ? "언론사 성향 값은 연구·조사 기반 초안(분류 기준 검토 중)" : "언론사 성향: 방송 한국갤럽 2025년 4분기 · 신문 빅카인즈 2021–22, 방향만 표시",
    "응답은 브라우저 안에서만 계산했고 어디에도 보내지 않았어요",
  ];
  foot.forEach((t, i) => ctx.fillText(t, P, 1130 + i * 38, W - 2 * P));
  ctx.fillStyle = C.ink;
  ctx.font = `500 26px ${MONO}`;
  ctx.fillText(site, P, H - 60);
  return cv;
}
