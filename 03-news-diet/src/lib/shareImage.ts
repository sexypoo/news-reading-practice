import { GROUP_SHADE, roundShares, signed } from "./format";
import { SELF_NAME, SIDE_NAME, SIDES, leanLabel, selfToScale, type DietResult } from "./score";
import { GROUPS, type SelfLean } from "./types";

/**
 * 공유용 이미지(1080×1350). 디자인 기준 v2를 따른다: 흰 바탕, Pretendard, 넓은 여백, 가는 큰 숫자,
 * 그라데이션 없는 막대. 매체 이름은 넣지 않고 집계 숫자만 그린다.
 * self가 null이면(답하지 않았거나 공유에서 뺐으면) 스스로 생각하는 위치를 그리지 않는다.
 * 받는 사람의 테마와 무관하게 늘 밝은 색으로 그린다(토큰의 라이트 값).
 */
const C = {
  paper: "#ffffff", ink: "#000000", ink2: "#6b6b6b", ink3: "#a3a3a3", rule: "#ebebeb",
  hl: "#ffe45c", lib: "#5b4bdb", mid: "#9a9a9a", con: "#c98a1b", none: "#d4d4d4",
};
const FONT = '"Pretendard Variable", "Pretendard", "Apple SD Gothic Neo", "Noto Sans KR", sans-serif';
const font = (weight: number, size: number) => `${weight} ${size}px ${FONT}`;

/** Pretendard는 글자 묶음별로 나눠 받으므로, 그릴 글자를 미리 불러 둔다. */
async function loadGlyphs(texts: string[]) {
  if (!document.fonts?.load) return;
  const all = texts.join("");
  await Promise.all([300, 400, 600, 700].map((w) => document.fonts.load(font(w, 40), all).catch(() => undefined)));
}

export async function drawShareImage(r: DietResult, self: SelfLean | null, draft: boolean, site: string): Promise<HTMLCanvasElement> {
  const W = 1080, H = 1350, P = 96, IW = W - 2 * P;
  const t = r.total || 1;
  const head = r.avgLean === null ? null : leanLabel(r.avgLean);
  const stats: [string, string][] = [
    ["성향 균형", r.balance === null ? "–" : `${r.balance}`],
    ["매체 다양성", r.variety === null ? "–" : `${r.variety}`],
    ["실질 매체 수", r.effectiveSources ? r.effectiveSources.toFixed(1) : "–"],
    ["출처 불명", `${Math.round(r.unclearShare * 100)}%`],
  ];
  const sideParts = [
    ...SIDES.map((s) => ({ w: r.sideShare[s] * r.ratedWeight, c: { L: C.lib, C: C.mid, R: C.con }[s], label: SIDE_NAME[s] })),
    { w: r.total - r.ratedWeight, c: C.none, label: "계산 제외" },
  ];
  const groupParts = GROUPS.map((g, i) => ({ w: r.groupWeight[g], c: `rgba(0,0,0,${GROUP_SHADE[i]})`, label: g }));
  const foot = [
    `성향 판단 가능 ${Math.round(r.coverage * 100)}%. 성향 위치는 근거 있는 언론사만으로 계산했어요.`,
    draft ? "언론사 성향 값은 연구와 조사에 기반한 초안이에요(분류 기준 검토 중)." : "언론사 성향은 방송 한국갤럽 2025년 4분기, 신문 빅카인즈 2021–22, 방향만 표시해요.",
    "응답은 브라우저 안에서만 계산했고 어디에도 보내지 않았어요.",
  ];
  // 비율은 합이 100이 되게 반올림한다(최대 잉여 방식).
  const legend = (parts: { w: number; label: string }[]) => {
    const shares = roundShares(parts.map((p) => p.w));
    return parts.flatMap((p, i) => (p.w > 0 ? [`${p.label} ${shares[i]}%`] : []));
  };
  await loadGlyphs([
    "뉴스 읽기 연습", "뉴스 식단", "내 식단은", "쪽", head ?? "성향을 말할 수 없는 식단", "실제 식단", "내가 생각하는 나", "진보 −1", "중도 0", "보수 +1",
    "0123456789+−.%–", ...stats.map((s) => s[0]), "성향, 전체 식단 기준", "매체 종류", ...legend(sideParts), ...legend(groupParts), ...foot, site,
    self === null ? "" : SELF_NAME[self],
  ]);

  const cv = document.createElement("canvas");
  cv.width = W;
  cv.height = H;
  const ctx = cv.getContext("2d")!;
  ctx.fillStyle = C.paper;
  ctx.fillRect(0, 0, W, H);
  ctx.textBaseline = "alphabetic";

  // 맨 위 한 줄
  ctx.fillStyle = C.ink;
  ctx.font = font(700, 26);
  ctx.fillText("뉴스 읽기 연습", P, P);
  const seriesW = ctx.measureText("뉴스 읽기 연습").width;
  ctx.fillStyle = C.ink2;
  ctx.font = font(400, 26);
  ctx.fillText("뉴스 식단", P + seriesW + 24, P);

  // 큰 제목: 성향 이름에 형광펜(글자 아래쪽 42% 높이)
  const hy = P + 150;
  ctx.font = font(700, 76);
  ctx.letterSpacing = "-2.6px";
  if (head) {
    const pre = "내 식단은 ";
    const preW = ctx.measureText(pre).width;
    const headW = ctx.measureText(head).width;
    ctx.fillStyle = C.hl;
    ctx.fillRect(P + preW - 4, hy - 76 * 0.42 + 6, headW + 8, 76 * 0.42);
    ctx.fillStyle = C.ink;
    ctx.fillText(`${pre}${head} 쪽`, P, hy);
  } else {
    ctx.fillStyle = C.ink;
    ctx.fillText("성향을 말할 수 없는 식단", P, hy);
  }
  ctx.letterSpacing = "0px";

  // 가는 큰 숫자 두 개: 실제 식단, 내가 생각하는 나
  const ny = hy + 210;
  ctx.font = font(300, 150);
  ctx.letterSpacing = "-5px";
  ctx.fillStyle = C.ink;
  ctx.fillText(r.avgLean === null ? "–" : signed(r.avgLean), P, ny);
  if (self !== null) {
    ctx.fillStyle = C.ink3;
    ctx.fillText(signed(selfToScale(self)), P + IW / 2, ny);
  }
  ctx.letterSpacing = "0px";
  ctx.font = font(600, 26);
  ctx.fillStyle = C.ink;
  ctx.fillText(`실제 식단 ${head ?? ""}`.trim(), P, ny + 50);
  if (self !== null) ctx.fillText(`내가 생각하는 나 ${SELF_NAME[self]}`, P + IW / 2, ny + 50);

  // 축: 옅은 선, 눈금, 실제(검정 원)와 자기 인식(빈 원)
  const ay = ny + 130;
  const ax = (v: number) => P + 12 + ((v + 1) / 2) * (IW - 24);
  ctx.fillStyle = C.rule;
  ctx.fillRect(P, ay - 2, IW, 4);
  ctx.fillStyle = C.ink3;
  for (const v of [-1, -0.5, 0, 0.5, 1]) ctx.fillRect(ax(v) - 1, ay - 12, 2, 24);
  if (self !== null) {
    ctx.beginPath();
    ctx.arc(ax(selfToScale(self)), ay, 18, 0, Math.PI * 2);
    ctx.fillStyle = C.paper;
    ctx.fill();
    ctx.lineWidth = 4;
    ctx.strokeStyle = C.ink2;
    ctx.stroke();
  }
  if (r.avgLean !== null) {
    ctx.beginPath();
    ctx.arc(ax(r.avgLean), ay, 18, 0, Math.PI * 2);
    ctx.fillStyle = C.ink;
    ctx.fill();
  }
  ctx.font = font(400, 22);
  ctx.fillStyle = C.ink2;
  ctx.fillText("진보 −1", P, ay + 52);
  ctx.textAlign = "center";
  ctx.fillText("중도 0", P + IW / 2, ay + 52);
  ctx.textAlign = "right";
  ctx.fillText("보수 +1", P + IW, ay + 52);
  ctx.textAlign = "left";

  // 점수 네 개: 가는 숫자 + 이름
  const sy = ay + 190;
  const colW = IW / 4;
  stats.forEach(([label, v], i) => {
    const x = P + i * colW;
    ctx.fillStyle = C.ink;
    ctx.font = font(300, 72);
    ctx.letterSpacing = "-2px";
    ctx.fillText(v, x, sy);
    ctx.letterSpacing = "0px";
    ctx.font = font(600, 24);
    ctx.fillText(label, x, sy + 44);
  });

  // 막대: 칸 사이 간격, 모서리 작게, 그라데이션 없음. 아래에 글자 범례
  const bar = (y: number, title: string, parts: { w: number; c: string; label: string }[]) => {
    ctx.font = font(600, 24);
    ctx.fillStyle = C.ink;
    ctx.fillText(title, P, y);
    const shown = parts.filter((p) => p.w > 0);
    const gap = 6;
    const usable = IW - gap * Math.max(0, shown.length - 1);
    let x = P;
    for (const p of shown) {
      const w = Math.max(4, (p.w / t) * usable);
      ctx.fillStyle = p.c;
      ctx.beginPath();
      ctx.roundRect(x, y + 22, w, 20, 4);
      ctx.fill();
      x += w + gap;
    }
    ctx.font = font(400, 22);
    ctx.fillStyle = C.ink2;
    ctx.fillText(legend(parts).join(",  "), P, y + 82, IW);
  };
  bar(sy + 130, "성향, 전체 식단 기준", sideParts);
  bar(sy + 260, "매체 종류", groupParts);

  // 꼬리
  ctx.font = font(400, 21);
  ctx.fillStyle = C.ink2;
  foot.forEach((line, i) => ctx.fillText(line, P, H - P - 92 + i * 34, IW));
  ctx.font = font(600, 22);
  ctx.fillStyle = C.ink;
  ctx.fillText(site, P, H - P + 20);
  return cv;
}
