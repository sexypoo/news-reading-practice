/*
 * "가정 비교" 차트 데이터를 미리 계산해 src/model/compare-data.json에 쓴다.
 * 모델(src/model)을 바꾼 뒤에는 `npm run precompute`를 다시 돌린다. 안 돌리면 npm test가 실패한다.
 */
import { writeFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { COMPARE_CLICKS, COMPARE_USERS, computeCompare } from "../src/model/compare";

const t0 = performance.now();
const series = computeCompare();
const ms = performance.now() - t0;

const out = fileURLToPath(new URL("../src/model/compare-data.json", import.meta.url));
writeFileSync(out, JSON.stringify({ clicks: COMPARE_CLICKS, users: COMPARE_USERS, series }, null, 2) + "\n");
console.log(`compare-data.json 저장 (${ms.toFixed(0)}ms)`);
