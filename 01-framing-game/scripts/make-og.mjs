// 공유 미리보기 이미지(public/og.png, 1200×630)를 만든다.
// 디자인 기준: 흰 바탕, Pretendard, 큰 제목, 색은 형광펜 하나만.
// 사용법: npm run make:og  (글꼴은 node_modules/pretendard의 OTF를 쓴다)
import { writeFile } from "node:fs/promises";
import { Resvg } from "@resvg/resvg-js";

const font = w => new URL(`../node_modules/pretendard/dist/public/static/Pretendard-${w}.otf`, import.meta.url).pathname;
const fontFiles = ["Regular", "SemiBold", "Bold"].map(font);
const W = 1200, H = 630, X = 80;
const INK = "#000000", INK2 = "#5c5c5c", HL = "#ffe45c";

const render = svg => new Resvg(svg, { font: { fontFiles, loadSystemFonts: false, defaultFontFamily: "Pretendard" } });
const svgOf = body => `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">${body}</svg>`;

// 형광펜 길이를 정하려고 "프레이밍" 한 단어의 실제 폭을 잰다.
const TITLE = 120;
const word = `<text x="${X}" y="400" font-family="Pretendard" font-weight="700" font-size="${TITLE}" letter-spacing="-3">프레이밍</text>`;
const box = render(svgOf(word)).getBBox();
if (!box) throw new Error("글꼴을 읽지 못했습니다. npm install을 먼저 하세요.");

const body = `
<rect width="${W}" height="${H}" fill="#ffffff"/>
<text x="${X}" y="118" font-family="Pretendard" font-weight="600" font-size="30" fill="${INK}">뉴스 읽기 연습</text>
<text x="${X + 236}" y="118" font-family="Pretendard" font-weight="400" font-size="30" fill="${INK2}">프레이밍 게임</text>
<text x="${X}" y="280" font-family="Pretendard" font-weight="700" font-size="${TITLE}" letter-spacing="-3" fill="${INK}">헤드라인</text>
<rect x="${X - 6}" y="${400 - TITLE * 0.42 + 6}" width="${box.width + 12}" height="${TITLE * 0.42}" fill="${HL}"/>
<text x="${X}" y="400" font-family="Pretendard" font-weight="700" font-size="${TITLE}" letter-spacing="-3" fill="${INK}">프레이밍 게임</text>
<text x="${X}" y="500" font-family="Pretendard" font-weight="400" font-size="34" fill="${INK2}">언론사 이름을 가린 실제 헤드라인 두 개, 어느 쪽이 진보이고 보수일까요?</text>
<text x="${X}" y="552" font-family="Pretendard" font-weight="400" font-size="34" fill="${INK2}">판단의 단서가 된 단어에 형광펜을 칠해 봅니다.</text>
`;

const png = render(svgOf(body)).render().asPng();
await writeFile(new URL("../public/og.png", import.meta.url), png);
console.log(`✓ public/og.png ${W}×${H}, ${(png.length / 1024).toFixed(0)}KB`);
