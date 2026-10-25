/** mulberry32: 시드가 같으면 같은 결과가 나오는 작은 난수 생성기. 상태를 돌려줘서 순수 함수로 쓸 수 있다. */
export function nextRandom(seed: number): [value: number, seed: number] {
  const s = (seed + 0x6d2b79f5) | 0;
  let t = s;
  t = Math.imul(t ^ (t >>> 15), t | 1);
  t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
  return [((t ^ (t >>> 14)) >>> 0) / 4294967296, s];
}

/** n개의 난수를 한 번에 뽑는다 */
export function randoms(seed: number, n: number): [values: number[], seed: number] {
  const out: number[] = [];
  let s = seed;
  for (let i = 0; i < n; i++) {
    const [v, ns] = nextRandom(s);
    out.push(v);
    s = ns;
  }
  return [out, s];
}
