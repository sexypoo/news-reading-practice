# 문제 추가하는 방법

문제 하나 = 같은 사건을 다룬 **진보 성향 매체 제목 1개 + 보수 성향 매체 제목 1개**(+ 참고용 제목 여러 개)입니다.
제목은 반드시 실제로 보도된 것이어야 하고, 지어내거나 고쳐 쓰면 안 됩니다.

## 1. 후보 모으기

```bash
npm run collect -- 키워드1 키워드2
```

- `scripts/feeds.json`에 적힌 언론사 RSS(한겨레·경향·조선·동아·연합, 정치/경제/사회)를 읽습니다.
- 키워드가 들어간 제목을 언론사별로 화면에 보여 주고, `data/candidates/날짜.json`에 저장합니다(커밋하지 않는 작업 파일).
- 저장하는 것은 제목·언론사·날짜·링크뿐입니다. 기사 본문(RSS의 description)은 버립니다.
- RSS는 최근 1~3일치만 담고 있으므로, 쓸 만한 사건을 봤으면 그날 바로 모아 두세요.

## 2. 짝 고르기

좋은 짝의 조건:

- **같은 사건, 같은 날 전후**의 보도일 것. 의견 기사·칼럼·사진 기사보다는 일반 기사 제목.
- 진보 쪽은 `lean: -1`, 보수 쪽은 `lean: 1`인 매체. 중도(`0`)나 분류 없음(`null`, 예: 연합뉴스) 매체는 `others`에만 넣습니다.
- 한쪽 제목에만 프레임 단어가 몰리지 않게. 세트 전체에서 진보·보수의 기법 수가 같아야 합니다(`npm run check:data`가 확인).
- '쉬운' 문제만 모으지 말 것. 진보 매체가 진보 정부를 비판하거나 양쪽이 같은 은유를 쓰는 사례가 오히려 학습에 좋습니다.

## 3. `src/data/rounds.json`에 추가

```jsonc
{
  "id": "영문-케밥-케이스",
  "topic": "짧은 주제",
  "event": "무슨 일이 있었는지 중립적으로 1~2문장 (제작자 작성)",
  "difficulty": 1,            // 1 쉬움 · 2 보통 · 3 어려움
  "pair": {
    "L": { "outlet": "hani", "title": "…", "date": "…", "url": "…", "frames": [{ "text": "제목 속 정확한 부분", "tech": "number" }] },
    "R": { "outlet": "chosun", "title": "…", "date": "…", "url": "…", "frames": [] }
  },
  "lesson": "공개 후 보여 줄 해설",
  "others": [ /* 같은 사건의 다른 제목들. note로 한 줄 설명 가능 */ ]
}
```

- `title`, `date`, `url`은 `data/candidates/*.json`에서 **복사해서 붙여 넣으세요**(직접 타이핑하지 말 것).
- `frames[].text`는 제목 안에 그대로 있는 부분 문자열이어야 합니다. 같은 말이 두 번 나오면 첫 번째가 칠해집니다.
- `tech`는 `src/data/techniques.ts`의 기법 id 중 하나: `number`, `contrast`, `repeat`, `motive`, `evaluation`, `intensifier`, `angle`, `metaphor`, `label`, `quote`, `verb`, `causal`.
- 언론사 성향은 뉴스 읽기 연습 공통 기준(`shared/outlets.json`)을 복사한 것입니다. `src/data/outlets.json`을 직접 고치지 마세요. 새 매체가 필요하면 공통 기준에 먼저 추가한 뒤 `npm run sync:outlets`로 복사합니다(`outlet` 값은 공통 기준의 `id`).

## 4. 확인

```bash
npm run check:data        # 형식, 성향 짝, 진보·보수 기법 수 균형
npm run verify:headlines  # 모든 링크를 열어 원문 페이지 제목과 대조
```

둘 다 통과해야 커밋합니다. `verify:headlines`는 기사가 삭제되거나 제목이 바뀐 경우도 잡아냅니다(언론사가 나중에 제목을 고치는 일은 흔합니다. 그때는 문제를 빼거나 수정된 제목으로 바꾸고 날짜를 남겨 두세요).

## 빅카인즈 API를 쓰게 되면

빅카인즈(한국언론진흥재단) Open API 키를 받으면 RSS 대신 과거 기사 검색이 가능해져, 같은 사건의 보도를 더 많은 매체·더 긴 기간에서 찾을 수 있습니다. 키는 코드에 넣지 말고 `.env.local`과 서버 함수(Vercel Functions)로만 다룹니다. 지금 코드에는 API 연동이 없습니다. 이용 조건(유료 여부 포함)을 확인한 뒤 붙일 예정입니다.
