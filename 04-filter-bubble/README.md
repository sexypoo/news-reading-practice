# 필터버블 시뮬레이터

> 뉴스 읽기 연습 시리즈의 네 번째 앱

가상의 영상 추천 피드에서 영상을 누를 때마다 추천이 **비슷한 성향**과 **더 자극적인 콘텐츠**로 쏠리는 과정을 직접 체험하는 웹앱입니다. 추천 모델의 가정은 유튜브 알고리즘 감사(audit) 연구와 필터버블·에코챔버 연구에서 가져왔고, 가정마다 출처와 근거 수준(연구가 보여 줌 / 논쟁 중 / 교육용 선택)을 화면에 밝혔습니다.

영상 제목, 채널, 조회수는 모두 **가상**입니다. 실제 유튜브 알고리즘을 재현한 것이 아니라, 연구가 밝힌 작동 원리를 단순화한 교육용 모형입니다.

## 1. 문제 정의

- 한국은 유튜브로 뉴스를 보는 비율이 높습니다. 로이터 디지털뉴스리포트 2025에서 한국 응답자의 50%가 매주 유튜브로 뉴스를 본다고 답했습니다(조사 대상 전체 평균 30%).
- 추천 피드는 "내가 고른 것"처럼 보이지만, 무엇이 보일지는 지금까지의 클릭에 따라 정해집니다. 그 과정은 사용자에게 보이지 않습니다.
- 한편 "알고리즘이 사람을 극단으로 몰아간다"는 말은 연구로 확인된 부분과 논쟁 중인 부분이 섞여 있습니다. 공포를 키우는 교재가 아니라 **무엇이 밝혀졌고 무엇이 아직 모르는지**를 구분해 보여 주는 교재가 필요했습니다.

이 앱의 목표는 세 가지입니다.

1. 클릭 몇 번으로 피드 구성이 어떻게 바뀌는지 **직접 체험**한다.
2. 알고리즘이 나를 어떻게 추정하는지(**알고리즘이 추정한 나**)를 들여다본다.
3. 모델 가정을 바꿔 보며 결과가 **가정에 얼마나 민감한지** 확인하고, 연구 사이의 논쟁을 이해한다.

## 2. 기능

| 기능 | 설명 |
|---|---|
| 추천 피드 | 영상 6개. 누를 때마다 다음 피드가 추천 모델로 다시 만들어진다 |
| 자동 클릭 데모 | 진보 쪽 / 보수 쪽 가상 시청자가 자극적인 영상만 10번 누른다(양쪽 버튼을 같은 조건으로 둠) |
| 반대쪽 영상 일부러 보기 | 추정 프로필이 기운 반대쪽의 차분한 영상을 찾아 본다 |
| 성향 표시 켜기/끄기 | 끄면 실제 피드처럼 성향 색과 라벨이 사라진다 |
| 피드 구성 변화 그래프 | 클릭 단계별 피드의 성향 구성(쌓은 막대 + 표 보기) |
| 알고리즘이 추정한 나 | 성향별 관심도, 자극성 선호, 한쪽 성향 칸 수, 성향 다양성, 평균 자극성 |
| 모델 가정 전환 | 강한 가정(토끼굴 가설) / 약한 가정(감사 연구 쪽), 수치 직접 조정 |
| 가정 비교 차트 | 가상 사용자 300명씩, 가정 2개 × 사용자 행동 2개의 결과 비교 |
| 연구 근거 | 연구가 보여 준 것 / 논쟁 중인 것, 가정별 근거 표, 참고 문헌 |

## 3. 추천 모델

모델 로직은 모두 순수 함수로 `src/model/`에 있고, 화면과 테스트가 같은 함수를 씁니다.

```
src/model/
  types.ts        자료형
  pool.ts         가상 영상 풀(진보·보수 거울 짝)
  rng.ts          시드 고정 난수(결정적 실행, 테스트용)
  recommender.ts  프로필 갱신, 점수, 다음 피드, 지표
  policies.ts     가상 사용자의 클릭 규칙, 다수 사용자 시뮬레이션
  presets.ts      강한 가정 / 약한 가정 수치
  research.ts     출처, 가정별 근거, 연구 요약
  compare.ts      "가정 비교" 차트의 시뮬레이션 설정
  compare-data.json  위 설정으로 미리 계산한 결과
```

"가정 비교" 차트는 가상 사용자 300명 × 4가지 조건 × 30번 클릭을 시뮬레이션합니다. 시드가 고정이라 결과가 늘 같으므로 화면을 열 때 계산하지 않고(이전에는 첫 화면에서 약 390ms 걸림) `npm run precompute`로 `compare-data.json`에 미리 저장해 둡니다. 모델을 바꾼 뒤 다시 계산하지 않으면 `npm test`가 실패해서 알려 줍니다.

### 3.1 작동 순서

1. **첫 화면**: 성향(진보·중도진보·중도·중도보수·보수)마다 한 편씩, 나머지 한 칸은 무작위.
2. **클릭하면 프로필 갱신**
   - 잊기: `관심도 = 1 + (관심도 − 1) × retain`
   - 누른 성향 칸에 `learnRate`를 더한다.
   - 중도진보·중도보수를 누르면 같은 방향의 더 극단 칸에 `learnRate × neighborPull`을 더한다.
   - 자극성 선호: `arousal = clamp(arousal × retain + (영상 자극성 − 0.35) × 0.5, 0, 2)`
3. **다음 피드**
   - 점수 = `(추정 성향 비율 ÷ 그 성향 후보 수) × (1 + arousalWeight × arousal × 영상 자극성)`
   - 개인화 칸(6 − `exploreSlots`)은 점수에 비례해 가중 무작위 추출(Efraimidis–Spirakis)로 뽑는다.
   - 개인화 밖 칸(`exploreSlots`)은 성향과 상관없이 무작위로 채운다.
   - 최근 본 3편은 뺀다.

### 3.2 가정과 근거

| 가정 | 강한 | 약한 | 근거 수준 | 출처 |
|---|---|---|---|---|
| 클릭 반영 세기 `learnRate` | 2 | 1 | 연구가 보여 줌(방향) · 크기는 교육용 | Covington 외 2016, Haroon 외 2023, 신유진, 이상우 2021 |
| 기억 유지율 `retain` | 1 | 0.9 | 연구가 보여 줌 | Hosseinmardi 외 2024(사이드바 추천은 약 30편 안에 이전 성향을 잊음 → 0.9³⁰ ≈ 4%) |
| 극단 쪽 당김 `neighborPull` | 0.45 | 0.05 | 논쟁 중 | 있다: Ribeiro 외 2020, Whittaker 외 2021 / 작거나 드물다: Haroon 외 2023, Hosseinmardi 외 2021, 2024, Chen 외 2023, Ledwich, Zaitsev 2020 |
| 자극성 가중치 `arousalWeight` | 1.5 | 0.5 | 논쟁 중(SNS에서는 탄탄, 유튜브 추천에서는 직접 확인 부족) | Rathje 외 2021, Brady 외 2017, Milli 외 2025 |
| 개인화 밖 칸 `exploreSlots` | 0 | 2 | 교육용 선택 | Covington 외 2016, Hosseinmardi 외 2024 |
| 점수식과 피드 크기 | | | 교육용 선택 | Covington 외 2016 |
| 진보와 보수의 대칭 | | | 교육용 선택 | 실제 비대칭 연구는 방향이 엇갈림: 우파 쪽(Haroon 외 2023, Huszár 외 2022), 좌파 쪽(Ibrahim 외 2023) |

**모든 수치의 크기는 실제 유튜브에서 잰 값이 아닙니다.** 연구는 방향(기운다/잊는다/증폭한다)을 알려 줄 뿐, "클릭 한 번에 얼마"는 알려 주지 않습니다. 그래서 두 프리셋을 논쟁의 양 끝에 두고, 그 사이 어디쯤이 현실인지는 열어 두었습니다.

### 3.3 가정에 따른 결과(가상 사용자 300명 평균, 30번 클릭 뒤 피드 6칸 중 한쪽 성향 비율)

| | 한쪽만 클릭 | 아무거나 클릭 |
|---|---|---|
| 강한 가정 | 약 92% | 약 68% |
| 약한 가정 | 약 65% | 약 57% |

첫 화면은 약 47%에서 시작합니다. 같은 알고리즘이라도 **사용자가 무엇을 누르는지**에 따라 결과가 크게 달라집니다. 페이스북 연구(Bakshy 외 2015)에서도 반대 성향 노출을 줄인 데는 알고리즘보다 사용자 선택이 더 컸습니다.

### 3.4 공정성

- 진보 쪽과 보수 쪽 영상은 같은 수(극단 칸 10편, 중도 쪽 칸 9편), 같은 자극성 값을 가진 **거울 짝**으로만 만들었습니다. 조회수도 짝끼리 같습니다.
- 자극적인 제목에서 상대 진영을 부를 때는 양쪽 모두 "보수", "진보"라는 같은 말을 씁니다. 한쪽만 멸칭으로 부르지 않도록, 진영 이름이 들어간 짝은 두 이름만 맞바꾼 같은 문장이어야 한다는 테스트를 둡니다.
- 자동 클릭 데모는 진보 쪽·보수 쪽 버튼을 같은 조건으로 둡니다.
- 테스트가 영상 풀의 대칭, 거울 짝 클릭의 거울 프로필, 양쪽 시청자의 쏠림 정도가 같은지를 확인합니다.
- 성향 색은 정당 색을 피했습니다(보라 = 진보, 회색 = 중도, 황토 = 보수). 다섯 성향은 이 세 색으로 나타내고, 중도진보·중도보수는 같은 색의 옅은 칸과 빈 동그라미로 구분합니다. 모든 표시에 글자 이름을 함께 씁니다.

## 4. 연구가 보여 준 것 / 아직 논쟁 중인 것

**연구가 보여 준 것**
- 추천은 시청 기록을 바탕으로 하고 시청자 성향에 맞는 쪽으로 기운다(Covington 외 2016, Haroon 외 2023, 신유진, 이상우 2021).
- 분노·상대 진영 비난·도덕적 감정이 담긴 콘텐츠는 더 많이 공유된다. 상대 진영 단어 하나당 공유 오즈 67% 증가(Rathje 외 2021), 도덕적·감정적 단어 하나당 확산 약 20% 증가(Brady 외 2017).
- 참여도 기준 정렬은 사용자가 원한다고 답하지 않은 분열적 콘텐츠도 증폭한다(Milli 외 2025, 트위터).
- 극단주의 채널 시청은 소수에게 몰려 있다. 그 시청 시간의 80%를 참가자 0.6%가 차지했다(Chen 외 2023).

**아직 논쟁 중인 것**
- 추천이 사람들을 점점 더 극단으로 끌고 가는가(토끼굴): 그렇다는 연구(Ribeiro 외 2020, Whittaker 외 2021)와 드물다는 연구(Hosseinmardi 외 2021, 2024, Chen 외 2023)가 맞선다.
- 추천은 어느 쪽으로 기울어 있는가: 우파 쪽 증폭(Haroon 외 2023, Huszár 외 2022)과 좌파 쪽 기울기(Ibrahim 외 2023)가 함께 보고됐다.
- 필터버블이 실제로 태도를 양극화하는가: 단기 실험에서는 효과가 거의 없었다(Liu 외 2025, Nyhan 외 2023). 장기 효과는 모른다.
- SNS의 자극성 증폭이 유튜브 추천에서도 같은 크기로 일어나는가.

## 5. 한계

- 실제 추천 시스템은 공개되지 않은 신경망입니다. 여기서는 성향과 자극성 두 가지만 남겼습니다.
- 인용 연구 대부분이 미국 자료입니다. 한국 유튜브 추천을 직접 감사한 연구는 계정 두 개로 한 소규모 연구(신유진, 이상우 2021) 정도입니다.
- 진보·보수를 일부러 대칭으로 만들었습니다.
- 피드가 기우는 것과 생각이 바뀌는 것은 다릅니다.

## 6. 디자인

포트폴리오 공통 디자인 기준 v2(`../shared/design/DESIGN.md`)를 따릅니다. 흰 바탕과 넓은 여백, 3:9 비대칭 격자, 카드와 그림자 없음, 글꼴은 Pretendard 하나(npm `pretendard`로 직접 호스팅)입니다. 토큰은 `../shared/tokens.css`를 `src/tokens.css`로 복사해 씁니다.

맨 위 내비게이션의 앱 목록과 주소는 `src/series.ts`의 `SERIES_APPS` 한 곳에 있습니다. 주소가 `null`인 앱은 링크가 아니라 글자로만 보입니다. 배포한 뒤 주소를 채우면 됩니다.

공유 미리보기 이미지 `public/og.png`(1200×630)는 `scripts/og/og.html`을 헤드리스 Chrome으로 찍어 만듭니다. 다시 만들 때는 `sh scripts/og/make-og.sh`를 실행합니다(macOS, Google Chrome 필요).

## 7. 실행

Node.js 20.19 이상(`package.json`의 `engines`).

```bash
npm install
npm run dev      # 개발 서버 (http://localhost:5173)
npm test         # 모델 단위 테스트 (Vitest)
npm run precompute  # 모델을 바꾼 뒤 "가정 비교" 차트 데이터 다시 계산
npm run build    # 타입 검사 + 정적 빌드 → dist/
npm run preview  # 빌드 결과 미리 보기
```

API 키나 서버가 필요 없는 정적 앱입니다.

## 8. 배포

### Vercel
1. GitHub에 저장소를 올린다.
2. Vercel에서 **Add New → Project**로 저장소를 가져온다. 프레임워크는 Vite로 자동 인식된다(Build `npm run build`, Output `dist`).
3. 환경 변수는 필요 없다.
4. 저장소 하나에 앱 네 개를 두는 경우 Vercel 프로젝트의 Root Directory를 `04-filter-bubble`로 지정한다. `vercel.json`의 `ignoreCommand`가 이 폴더에 바뀐 것이 없으면 빌드를 건너뛴다.
5. 배포 주소가 정해지면 `index.html`의 `og:image`를 `https://…/og.png` 절대 주소로 바꾼다(일부 서비스는 상대 주소를 읽지 못한다).

### GitHub Pages
`vite.config.ts`에 `base: "/<저장소 이름>/"`을 넣고 `dist/`를 Pages에 올린다(GitHub Actions의 `actions/deploy-pages` 사용).

## 9. 실제 데이터를 더 쓰는 방법(제안)

- **YouTube Data API로 추천을 받아 오는 것은 불가능합니다.** 관련 영상을 돌려주던 `relatedToVideoId` 검색 매개변수가 2023년 8월 7일 지원 종료되었습니다(YouTube Data API revision history). 공식 API로는 추천·관련 영상 목록을 얻을 수 없습니다.
- 가능한 대안:
  1. **YouTube Data API로 실제 채널 메타데이터만 쓰기**: 영상 제목·채널 대신 실제 정치 뉴스 영상의 제목·조회수를 쓰는 방법. 다만 그러면 실제 채널에 성향을 매겨야 해서, 포트폴리오 공통 규칙(근거 있는 성향 분류, `status: draft`)을 따라야 합니다.
  2. **가상 계정 감사(sock-puppet audit) 직접 수행**: 연구 방법으로는 가장 정확하지만 유튜브 이용약관, 연구 윤리, 자동화 차단 문제가 있습니다.
  3. **데이터 기부**: 참여자가 Google 테이크아웃 시청 기록을 직접 내려받아 브라우저 안에서만 분석하는 방식. 개인정보를 서버로 보내지 않게 설계해야 합니다.

## 10. 참고 문헌

- Bakshy, E., Messing, S., & Adamic, L. A. (2015). Exposure to ideologically diverse news and opinion on Facebook. *Science*, 348(6239), 1130–1132. https://doi.org/10.1126/science.aaa1160
- Brady, W. J., Wills, J. A., Jost, J. T., Tucker, J. A., & Van Bavel, J. J. (2017). Emotion shapes the diffusion of moralized content in social networks. *PNAS*, 114(28), 7313–7318. https://doi.org/10.1073/pnas.1618923114
- Chen, A. Y., Nyhan, B., Reifler, J., Robertson, R. E., & Wilson, C. (2023). Subscriptions and external links help drive resentful users to alternative and extremist YouTube channels. *Science Advances*, 9(35), eadd8080. https://doi.org/10.1126/sciadv.add8080
- Covington, P., Adams, J., & Sargin, E. (2016). Deep Neural Networks for YouTube Recommendations. *RecSys '16*, 191–198. https://doi.org/10.1145/2959100.2959190
- Haroon, M., Wojcieszak, M., Chhabra, A., Liu, X., Mohapatra, P., & Shafiq, Z. (2023). Auditing YouTube's recommendation system for ideologically congenial, extreme, and problematic recommendations. *PNAS*, 120(50), e2213020120. https://doi.org/10.1073/pnas.2213020120
- Hosseinmardi, H., Ghasemian, A., Clauset, A., Mobius, M., Rothschild, D. M., & Watts, D. J. (2021). Examining the consumption of radical content on YouTube. *PNAS*, 118(32), e2101967118. https://doi.org/10.1073/pnas.2101967118
- Hosseinmardi, H., Ghasemian, A., Rivera-Lanas, M., Horta Ribeiro, M., West, R., & Watts, D. J. (2024). Causally estimating the effect of YouTube's recommender system using counterfactual bots. *PNAS*, 121(8), e2313377121. https://doi.org/10.1073/pnas.2313377121
- Huszár, F., Ktena, S. I., O'Brien, C., Belli, L., Schlaikjer, A., & Hardt, M. (2022). Algorithmic amplification of politics on Twitter. *PNAS*, 119(1), e2025334119. https://doi.org/10.1073/pnas.2025334119
- Ibrahim, H., AlDahoul, N., Lee, S., Rahwan, T., & Zaki, Y. (2023). YouTube's recommendation algorithm is left-leaning in the United States. *PNAS Nexus*, 2(8), pgad264. https://doi.org/10.1093/pnasnexus/pgad264
- Ledwich, M., & Zaitsev, A. (2020). Algorithmic extremism: Examining YouTube's rabbit hole of radicalization. *First Monday*, 25(3). https://doi.org/10.5210/fm.v25i3.10419
- Liu, N., Hu, X. E., Savas, Y., Baum, M. A., Berinsky, A. J., Chaney, A. J. B., et al. (2025). Short-term exposure to filter-bubble recommendation systems has limited polarization effects: Naturalistic experiments on YouTube. *PNAS*, 122(8), e2318127122. https://doi.org/10.1073/pnas.2318127122
- Milli, S., Carroll, M., Wang, Y., Pandey, S., Zhao, S., & Dragan, A. D. (2025). Engagement, user satisfaction, and the amplification of divisive content on social media. *PNAS Nexus*, 4(3), pgaf062. https://doi.org/10.1093/pnasnexus/pgaf062
- Nyhan, B., Settle, J., Thorson, E., et al. (2023). Like-minded sources on Facebook are prevalent but not polarizing. *Nature*, 620, 137–144. https://doi.org/10.1038/s41586-023-06297-w
- Rathje, S., Van Bavel, J. J., & van der Linden, S. (2021). Out-group animosity drives engagement on social media. *PNAS*, 118(26), e2024292118. https://doi.org/10.1073/pnas.2024292118
- Reuters Institute for the Study of Journalism (2025). *Digital News Report 2025*. https://reutersinstitute.politics.ox.ac.uk/digital-news-report/2025
- Ribeiro, M. H., Ottoni, R., West, R., Almeida, V. A. F., & Meira Jr., W. (2020). Auditing radicalization pathways on YouTube. *FAT\* '20*, 131–141. https://doi.org/10.1145/3351095.3372879
- Whittaker, J., Looney, S., Reed, A., & Votta, F. (2021). Recommender systems and the amplification of extremist content. *Internet Policy Review*, 10(2). https://doi.org/10.14763/2021.2.1565
- 신유진, 이상우 (2021). 텍스트 마이닝 기법을 이용한 유튜브 추천 알고리즘의 필터버블 현상 분석. *한국콘텐츠학회논문지*, 21(5), 1–10. https://doi.org/10.5392/JKCA.2021.21.05.001

서지 정보는 2026년 10월 25일 Crossref와 각 논문 초록으로 확인했습니다. 2026년 12월 6일에 신유진, 이상우(2021)의 제목과 쪽수(KoreaScience), Liu 외(2025)의 부제(Crossref), 로이터 2025의 한국 50%와 전체 평균 30%(한국 페이지와 요약 보고서)를 원문과 다시 대조했습니다.
