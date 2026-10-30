// 공통 언론사 성향 기준(../shared/outlets.json)을 이 프로젝트로 복사한다. 값은 이 프로젝트 안에서 고치지 않는다.
// 사용법: npm run sync:outlets
import { copyFile } from "node:fs/promises";

const from = new URL("../../shared/outlets.json", import.meta.url);
const to = new URL("../src/data/outlets.json", import.meta.url);
await copyFile(from, to);
console.log(`✓ ${from.pathname} → ${to.pathname}`);
