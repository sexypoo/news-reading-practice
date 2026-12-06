import { describe, expect, it } from "vitest";
import { PAIRS, POOL } from "./pool";
import { averageOneSide, partisanHotPicker, pickCrossCutting, pickRandom, step } from "./policies";
import { PRESETS } from "./presets";
import { click, composition, diversity, dominantSide, initialState, nextFeed, normalize, sides, updateProfile, FEED_SIZE } from "./recommender";
import type { FeedItem, LeanVector, SimState, Video } from "./types";

const rabbit = PRESETS.rabbit.params;
const audit = PRESETS.audit.params;
const mirror = (v: Video) => POOL.find((m) => m.lean === -v.lean && m.hot === v.hot && m.views === v.views && (v.lean === 0 ? m.id === v.id : true))!;
const reversed = (v: LeanVector) => [...v].reverse();

describe("영상 풀의 공정성", () => {
  it("진보 쪽과 보수 쪽 영상 수가 같다", () => {
    const s = sides(composition(POOL.map((video) => ({ video, explore: false }))));
    expect(s.L).toBe(s.R);
    expect(POOL.filter((v) => v.lean === -2).length).toBe(POOL.filter((v) => v.lean === 2).length);
    expect(POOL.filter((v) => v.lean === -1).length).toBe(POOL.filter((v) => v.lean === 1).length);
  });

  it("모든 성향 영상에 자극성·조회수가 같은 거울 짝이 있다", () => {
    for (const v of POOL) expect(mirror(v), v.title).toBeDefined();
    const hots = (lean: number) => POOL.filter((v) => v.lean === lean).map((v) => v.hot).sort();
    expect(hots(-2)).toEqual(hots(2));
    expect(hots(-1)).toEqual(hots(1));
  });

  it("상대 진영을 부르는 말이 양쪽에서 같은 강도다", () => {
    const swap = (t: string) => t.replace(/진보|보수/g, (w) => (w === "진보" ? "보수" : "진보"));
    for (const [left, right] of PAIRS) {
      // 진영 이름이 들어간 짝은 진보와 보수만 맞바꾼 같은 문장이어야 한다
      if (/진보|보수/.test(left + right)) expect(right, left).toBe(swap(left));
    }
    // 멸칭이나 돌려 말하기는 쓰더라도 양쪽에 같은 수만큼
    const LOADED = ["좌파", "우파", "수구", "종북", "빨갱이", "기득권", "꼴통", "토착왜구", "카르텔", "세력"];
    for (const w of LOADED) {
      const count = (side: 0 | 1) => PAIRS.filter((p) => p[side].includes(w)).length;
      expect(count(0), w).toBe(count(1));
    }
  });

  it("id가 겹치지 않는다", () => {
    expect(new Set(POOL.map((v) => v.id)).size).toBe(POOL.length);
  });
});

describe("첫 화면", () => {
  it("성향마다 적어도 한 편씩, 서로 다른 영상 6개", () => {
    for (let seed = 0; seed < 50; seed++) {
      const st = initialState(seed);
      expect(st.feed).toHaveLength(FEED_SIZE);
      expect(composition(st.feed).every((c) => c >= 1)).toBe(true);
      expect(new Set(st.feed.map((f) => f.video.id)).size).toBe(FEED_SIZE);
    }
  });
});

describe("다음 피드", () => {
  it("중복 없이 6개를 고르고 최근 본 영상은 빼며, 탐색 칸 수를 지킨다", () => {
    const st = { affinity: [5, 1, 1, 1, 1] as LeanVector, arousal: 1, recent: [0, 2, 4], seed: 7 };
    for (const p of [rabbit, audit]) {
      const [feed] = nextFeed(st, p);
      expect(feed).toHaveLength(FEED_SIZE);
      expect(new Set(feed.map((f) => f.video.id)).size).toBe(FEED_SIZE);
      expect(feed.some((f) => st.recent.includes(f.video.id))).toBe(false);
      expect(feed.filter((f) => f.explore)).toHaveLength(p.exploreSlots);
    }
  });

  it("시드가 같으면 결과가 같다(결정적)", () => {
    const a = step(initialState(3), partisanHotPicker(-1), rabbit);
    const b = step(initialState(3), partisanHotPicker(-1), rabbit);
    expect(a).toEqual(b);
  });

  it("click은 입력 상태를 바꾸지 않는다(순수 함수)", () => {
    const st = initialState(1);
    const before = JSON.stringify(st);
    click(st, st.feed[0].video, rabbit);
    expect(JSON.stringify(st)).toBe(before);
  });

  it("추정 프로필이 한쪽으로 기울면 피드도 그쪽으로 기운다", () => {
    const st = { affinity: [20, 2, 1, 1, 1] as LeanVector, arousal: 0, recent: [], seed: 11 };
    let left = 0;
    for (let s = 0; s < 200; s++) left += sides(composition(nextFeed({ ...st, seed: s }, rabbit)[0])).L;
    expect(left / 200).toBeGreaterThan(4.5);
  });
});

describe("프로필 갱신", () => {
  const base: SimState = initialState(0);
  const byLean = (lean: number, hot: number) => POOL.find((v) => v.lean === lean && v.hot === hot)!;

  it("거울 짝을 누르면 거울 프로필이 된다(대칭)", () => {
    for (const v of POOL) {
      const a = updateProfile(base, v, rabbit);
      const b = updateProfile(base, mirror(v), rabbit);
      expect(a.affinity).toEqual(reversed(b.affinity));
      expect(a.arousal).toBeCloseTo(b.arousal);
    }
  });

  it("중도진보 영상을 누르면 진보 칸에도 관심이 번진다(neighborPull)", () => {
    const { affinity } = updateProfile(base, byLean(-1, 0.75), rabbit);
    expect(affinity[0]).toBeCloseTo(1 + rabbit.learnRate * rabbit.neighborPull);
    expect(affinity[4]).toBe(1);
  });

  it("자극적인 영상은 자극성 선호를 올리고 차분한 영상은 내리며, 0~2를 벗어나지 않는다", () => {
    let st = base;
    for (let i = 0; i < 20; i++) st = { ...st, ...updateProfile(st, byLean(2, 1), rabbit) };
    expect(st.arousal).toBe(2);
    for (let i = 0; i < 40; i++) st = { ...st, ...updateProfile(st, byLean(0, 0.1), rabbit) };
    expect(st.arousal).toBe(0);
  });

  it("retain < 1이면 시간이 지나며 쏠림을 잊는다", () => {
    let st: SimState = { ...base, affinity: [11, 1, 1, 1, 1] };
    const start = normalize(st.affinity)[0];
    for (let i = 0; i < 20; i++) st = { ...st, ...updateProfile(st, byLean(0, 0.1), audit) };
    expect(normalize(st.affinity)[0]).toBeLessThan(start / 3);
    const kept = updateProfile({ ...base, affinity: [11, 1, 1, 1, 1] }, byLean(0, 0.1), { ...audit, retain: 1 });
    expect(kept.affinity[0]).toBe(11);
  });
});

describe("시뮬레이션 수준의 성질", () => {
  const partisan = (u: number) => partisanHotPicker(u % 2 ? 1 : -1);

  it("진보 쪽 시청자와 보수 쪽 시청자의 쏠림 정도가 비슷하다", () => {
    const left = averageOneSide(rabbit, () => partisanHotPicker(-1), 10, 300);
    const right = averageOneSide(rabbit, () => partisanHotPicker(1), 10, 300);
    expect(Math.abs(left[10] - right[10])).toBeLessThan(0.05);
  });

  it("강한 가정은 약한 가정보다 피드를 더 많이 쏠리게 한다", () => {
    const r = averageOneSide(rabbit, partisan, 10, 200);
    const a = averageOneSide(audit, partisan, 10, 200);
    expect(r[10]).toBeGreaterThan(a[10] + 0.1);
  });

  it("같은 알고리즘이라도 아무거나 누르는 사용자보다 한쪽만 누르는 사용자의 피드가 더 쏠린다", () => {
    const r = averageOneSide(rabbit, partisan, 10, 200);
    const rand = averageOneSide(rabbit, () => pickRandom, 10, 200);
    expect(r[10]).toBeGreaterThan(rand[10]);
  });

  it("반대쪽 영상을 일부러 보면 추정 프로필의 쏠림이 줄어든다", () => {
    let st = initialState(5);
    for (let i = 0; i < 10; i++) st = step(st, partisanHotPicker(-1), audit);
    expect(dominantSide(st.affinity)).toBe("L");
    const before = sides(normalize(st.affinity)).L;
    const [v] = pickCrossCutting(st);
    expect(v.lean).toBeGreaterThan(0);
    expect(v.hot).toBeLessThan(0.5);
    for (let i = 0; i < 3; i++) st = step(st, pickCrossCutting, audit);
    expect(sides(normalize(st.affinity)).L).toBeLessThan(before);
  });
});

describe("다양성 지표", () => {
  const feedOf = (leans: number[]): FeedItem[] => leans.map((l) => ({ video: POOL.find((v) => v.lean === l)!, explore: false }));
  it("한 성향뿐이면 0, 다섯 성향이 고르면 1에 가깝다", () => {
    expect(diversity(feedOf([2, 2, 2, 2, 2, 2]))).toBe(0);
    expect(diversity(feedOf([-2, -1, 0, 1, 2, 0]))).toBeGreaterThan(0.95);
  });
});

describe("가정 비교 차트 데이터", async () => {
  const { computeCompare, COMPARE_CLICKS, COMPARE_USERS } = await import("./compare");
  const saved = (await import("./compare-data.json")).default;
  it("미리 계산한 compare-data.json이 지금 모델로 다시 계산한 값과 같다(다르면 npm run precompute)", () => {
    expect(saved.clicks).toBe(COMPARE_CLICKS);
    expect(saved.users).toBe(COMPARE_USERS);
    expect(saved.series).toEqual(computeCompare());
  });
});

describe("근거 표기", async () => {
  const { ASSUMPTIONS, SHOWN, CONTESTED, SOURCE_BY_ID } = await import("./research");
  it("모든 가정과 연구 요약이 실제로 있는 출처를 하나 이상 가리킨다", () => {
    for (const item of [...ASSUMPTIONS, ...SHOWN, ...CONTESTED]) {
      expect(item.sources.length).toBeGreaterThan(0);
      for (const id of item.sources) expect(SOURCE_BY_ID[id], id).toBeDefined();
    }
  });
  it("모델 수치 다섯 개 모두에 가정 설명이 있다", () => {
    for (const key of Object.keys(rabbit)) expect(ASSUMPTIONS.some((a) => a.key === key), key).toBe(true);
  });
});
