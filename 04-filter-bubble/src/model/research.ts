import type { ModelParams } from "./types";

/*
 * 모델 가정과 화면 문구가 기대는 연구 목록. 서지 정보와 수치는 2026-10-25에 Crossref와 초록으로 확인했고, 2026-12-06에 신유진, 이상우(2021)의 쪽수, Liu 외(2025)의 부제, 로이터 2025 수치를 원문과 다시 대조했다.
 * 수치는 초록(또는 본문이라고 밝힌 곳)에 적힌 그대로 옮긴다.
 */
export interface Source {
  id: string;
  short: string;
  cite: string;
  url: string;
  finding: string;
}

export const SOURCES: Source[] = [
  {
    id: "covington2016",
    short: "Covington 외 2016",
    cite: "Covington, P., Adams, J., & Sargin, E. (2016). Deep Neural Networks for YouTube Recommendations. RecSys '16, 191–198.",
    url: "https://doi.org/10.1145/2959100.2959190",
    finding: "유튜브 엔지니어들이 공개한 추천 구조. 시청 기록이 핵심 입력이고, 순위 모델은 클릭이 아니라 예상 시청 시간을 학습한다. 신선도(영상 나이)도 입력으로 쓴다.",
  },
  {
    id: "haroon2023",
    short: "Haroon 외 2023",
    cite: "Haroon, M., Wojcieszak, M., Chhabra, A., Liu, X., Mohapatra, P., & Shafiq, Z. (2023). Auditing YouTube's recommendation system for ideologically congenial, extreme, and problematic recommendations. PNAS, 120(50), e2213020120.",
    url: "https://doi.org/10.1073/pnas.2213020120",
    finding: "가상 계정(sock puppet) 10만 개 감사. 추천은 시청자 성향에 맞는(congenial) 쪽으로 기울고, 우파 성향 계정에서는 추천을 따라갈수록 더 기울었다. 극단성 증가는 의미 있게 크지 않았다. 문제 채널 추천은 최대 2.5%였지만 사용자의 36.1% 이상이 마주쳤다.",
  },
  {
    id: "shin2021",
    short: "신유진, 이상우 2021",
    cite: "신유진, 이상우 (2021). 텍스트 마이닝 기법을 이용한 유튜브 추천 알고리즘의 필터버블 현상 분석. 한국콘텐츠학회논문지, 21(5), 1–10.",
    url: "https://doi.org/10.5392/JKCA.2021.21.05.001",
    finding: "보수·진보 성향으로 학습시킨 새 계정 두 개를 일주일 운영한 결과, 추천이 점점 계정 성향에 맞는 쪽으로 바뀌었다. 설문 응답자 약 77%에서 선택적 노출이 나타났다.",
  },
  {
    id: "hosseinmardi2024",
    short: "Hosseinmardi 외 2024",
    cite: "Hosseinmardi, H., Ghasemian, A., Rivera-Lanas, M., Horta Ribeiro, M., West, R., & Watts, D. J. (2024). Causally estimating the effect of YouTube's recommender system using counterfactual bots. PNAS, 121(8), e2313377121.",
    url: "https://doi.org/10.1073/pnas.2313377121",
    finding: "실제 사용자 기록을 따라 하다가 추천만 따르게 바꾼 '반사실 봇' 실험. 추천만 따르면 오히려 덜 당파적인 영상을 보게 됐고, 사이드바 추천은 약 30편 안에 이전 성향을 '잊었다'.",
  },
  {
    id: "ribeiro2020",
    short: "Ribeiro 외 2020",
    cite: "Ribeiro, M. H., Ottoni, R., West, R., Almeida, V. A. F., & Meira Jr., W. (2020). Auditing radicalization pathways on YouTube. FAT* '20, 131–141.",
    url: "https://doi.org/10.1145/3351095.3372879",
    finding: "채널 349개, 영상 33만 개, 추천 200만 건 이상 분석. 댓글 작성자들이 온건한 채널에서 더 극단적인 채널로 옮겨 가는 흐름을 확인했고, 극우 채널은 주로 채널 추천을 통해 닿을 수 있었다.",
  },
  {
    id: "whittaker2021",
    short: "Whittaker 외 2021",
    cite: "Whittaker, J., Looney, S., Reed, A., & Votta, F. (2021). Recommender systems and the amplification of extremist content. Internet Policy Review, 10(2).",
    url: "https://doi.org/10.14763/2021.2.1565",
    finding: "유튜브·레딧·갭 비교 감사. 유튜브 추천은 극단적 콘텐츠를 증폭했고, 레딧과 갭에서는 그런 증폭이 보이지 않았다.",
  },
  {
    id: "hosseinmardi2021",
    short: "Hosseinmardi 외 2021",
    cite: "Hosseinmardi, H., Ghasemian, A., Clauset, A., Mobius, M., Rothschild, D. M., & Watts, D. J. (2021). Examining the consumption of radical content on YouTube. PNAS, 118(32), e2101967118.",
    url: "https://doi.org/10.1073/pnas.2101967118",
    finding: "미국인 30만 명 이상의 실제 시청 기록(2016–2019) 관찰 연구. 극우 콘텐츠 소비가 추천 때문이라는 체계적 증거는 찾지 못했다. 관찰 연구라서 알고리즘이 전혀 영향이 없다는 증명은 아니다.",
  },
  {
    id: "chen2023",
    short: "Chen 외 2023",
    cite: "Chen, A. Y., Nyhan, B., Reifler, J., Robertson, R. E., & Wilson, C. (2023). Subscriptions and external links help drive resentful users to alternative and extremist YouTube channels. Science Advances, 9(35), eadd8080.",
    url: "https://doi.org/10.1126/sciadv.add8080",
    finding: "1,181명의 브라우저 기록. 극단주의 채널 영상을 한 번이라도 본 사람은 6.1%였고, 그 시청 시간의 80%를 참가자 0.6%가 차지했다. 추천을 따라 점점 극단으로 가는 '토끼굴' 경로는 전체 시청의 0.01%(본문)에 그쳤다. 구독과 외부 링크가 주된 경로였다.",
  },
  {
    id: "ledwich2020",
    short: "Ledwich, Zaitsev 2020",
    cite: "Ledwich, M., & Zaitsev, A. (2020). Algorithmic extremism: Examining YouTube's rabbit hole of radicalization. First Monday, 25(3).",
    url: "https://doi.org/10.5210/fm.v25i3.10419",
    finding: "채널 약 800개 분석. 추천은 주류 언론 쪽을 밀어 주고 극단 채널에서 멀어지게 했다고 보고했다. 로그아웃 상태(개인화 없음)로 수집해 방법론 비판을 많이 받았다.",
  },
  {
    id: "ibrahim2023",
    short: "Ibrahim 외 2023",
    cite: "Ibrahim, H., AlDahoul, N., Lee, S., Rahwan, T., & Zaki, Y. (2023). YouTube's recommendation algorithm is left-leaning in the United States. PNAS Nexus, 2(8), pgad264.",
    url: "https://doi.org/10.1093/pnasnexus/pgad264",
    finding: "가상 계정 감사. 추천이 극좌보다 극우에서 더 강하게 사용자를 끌어냈고, 시청 기록이 없어도 왼쪽으로 기울었다. 우파 쪽 비대칭을 보고한 Haroon 외(2023)와 방향이 반대다.",
  },
  {
    id: "rathje2021",
    short: "Rathje 외 2021",
    cite: "Rathje, S., Van Bavel, J. J., & van der Linden, S. (2021). Out-group animosity drives engagement on social media. PNAS, 118(26), e2024292118.",
    url: "https://doi.org/10.1073/pnas.2024292118",
    finding: "페이스북·트위터 게시물 273만 개 분석. 상대 진영을 가리키는 단어가 하나 늘 때마다 공유될 오즈(odds)가 67% 늘었다.",
  },
  {
    id: "brady2017",
    short: "Brady 외 2017",
    cite: "Brady, W. J., Wills, J. A., Jost, J. T., Tucker, J. A., & Van Bavel, J. J. (2017). Emotion shapes the diffusion of moralized content in social networks. PNAS, 114(28), 7313–7318.",
    url: "https://doi.org/10.1073/pnas.1618923114",
    finding: "트윗 56만 개 분석. 도덕적·감정적 단어가 하나 늘 때마다 확산이 약 20% 늘었다.",
  },
  {
    id: "milli2025",
    short: "Milli 외 2025",
    cite: "Milli, S., Carroll, M., Wang, Y., Pandey, S., Zhao, S., & Dragan, A. D. (2025). Engagement, user satisfaction, and the amplification of divisive content on social media. PNAS Nexus, 4(3), pgaf062.",
    url: "https://doi.org/10.1093/pnasnexus/pgaf062",
    finding: "트위터 알고리즘 감사. 참여도 기준 정렬은 사용자가 스스로 원한다고 답하지 않은 적대적·분열적 게시물을 증폭했다. 사용자가 밝힌 선호로 정렬하면 이런 글은 줄었지만 끼리끼리 노출은 강해질 수 있었다.",
  },
  {
    id: "bakshy2015",
    short: "Bakshy 외 2015",
    cite: "Bakshy, E., Messing, S., & Adamic, L. A. (2015). Exposure to ideologically diverse news and opinion on Facebook. Science, 348(6239), 1130–1132.",
    url: "https://doi.org/10.1126/science.aaa1160",
    finding: "페이스북 사용자 1,010만 명 분석. 반대 성향 뉴스 노출을 줄인 것은 피드 순위 알고리즘보다 사용자 자신의 선택이 더 컸다.",
  },
  {
    id: "liu2025",
    short: "Liu 외 2025",
    cite: "Liu, N., Hu, X. E., Savas, Y., Baum, M. A., Berinsky, A. J., Chaney, A. J. B., et al. (2025). Short-term exposure to filter-bubble recommendation systems has limited polarization effects: Naturalistic experiments on YouTube. PNAS, 122(8), e2318127122.",
    url: "https://doi.org/10.1073/pnas.2318127122",
    finding: "유튜브와 비슷한 플랫폼을 만들어 약 9,000명에게 필터버블형 추천을 실험한 결과, 단기적으로는 정치적 양극화 효과가 감지되지 않았다.",
  },
  {
    id: "nyhan2023",
    short: "Nyhan 외 2023",
    cite: "Nyhan, B., Settle, J., Thorson, E., et al. (2023). Like-minded sources on Facebook are prevalent but not polarizing. Nature, 620, 137–144.",
    url: "https://doi.org/10.1038/s41586-023-06297-w",
    finding: "2020년 미국 대선 기간 23,377명의 피드에서 같은 성향 출처를 약 3분의 1 줄였지만, 태도 지표 8개에서 효과가 없었다.",
  },
  {
    id: "huszar2022",
    short: "Huszár 외 2022",
    cite: "Huszár, F., Ktena, S. I., O'Brien, C., Belli, L., Schlaikjer, A., & Hardt, M. (2022). Algorithmic amplification of politics on Twitter. PNAS, 119(1), e2025334119.",
    url: "https://doi.org/10.1073/pnas.2025334119",
    finding: "트위터 내부 무작위 실험. 7개국 중 6개국에서 우파 정치 콘텐츠가 좌파보다 더 증폭됐다. 극좌·극우가 더 증폭되지는 않았다.",
  },
  {
    id: "reuters2025",
    short: "로이터 디지털뉴스리포트 2025",
    cite: "Reuters Institute for the Study of Journalism (2025). Digital News Report 2025.",
    url: "https://reutersinstitute.politics.ox.ac.uk/digital-news-report/2025",
    finding: "한국 응답자의 50%가 매주 유튜브로 뉴스를 본다(조사 대상 전체 평균 30%).",
  },
];

export const SOURCE_BY_ID = Object.fromEntries(SOURCES.map((s) => [s.id, s])) as Record<string, Source>;

/** 근거 수준: 연구가 보여 준 것 / 연구끼리 엇갈리는 것 / 연구가 정해 주지 않아 교육용으로 고른 것 */
export type Evidence = "shown" | "contested" | "design";

export const EVIDENCE_LABEL: Record<Evidence, string> = {
  shown: "연구가 보여 줌",
  contested: "논쟁 중",
  design: "교육용 선택",
};

export interface Assumption {
  key: keyof ModelParams | "magnitude" | "symmetry";
  name: string;
  what: string;
  evidence: Evidence;
  why: string;
  sources: string[];
}

export const ASSUMPTIONS: Assumption[] = [
  {
    key: "learnRate",
    name: "클릭 반영 세기",
    what: "영상을 한 번 누를 때마다 그 성향 칸의 관심도를 이만큼 올린다.",
    evidence: "shown",
    why: "추천이 시청 기록을 핵심 입력으로 쓰고, 그 결과 시청자 성향에 맞는 쪽으로 기운다는 점은 회사 공개 자료와 미국·한국 감사 연구가 함께 보여 준다. 다만 '한 번에 얼마'라는 크기는 어떤 연구도 알려 주지 않아 값은 교육용이다.",
    sources: ["covington2016", "haroon2023", "shin2021"],
  },
  {
    key: "retain",
    name: "기억 유지율",
    what: "클릭할 때마다 이전 관심도 중 이 비율만 남고 나머지는 처음 상태로 돌아간다. 1이면 영영 잊지 않는다.",
    evidence: "shown",
    why: "반사실 봇 실험에서 사이드바 추천은 약 30편 안에 이전 성향을 잊었다. 약한 가정의 0.9는 30번 클릭 뒤 0.9³⁰ ≈ 4%만 남도록 맞춘 값이다. 강한 가정의 1(잊지 않음)은 이 결과와 맞지 않는 극단 설정이다.",
    sources: ["hosseinmardi2024"],
  },
  {
    key: "neighborPull",
    name: "극단 쪽 당김",
    what: "중도진보·중도보수 영상을 누르면, 같은 방향의 더 극단적인 칸에도 관심이 이 비율만큼 번진다.",
    evidence: "contested",
    why: "온건한 채널에서 극단적인 채널로 옮겨 가는 흐름과 극단 콘텐츠 증폭을 보고한 연구가 있지만, 실제 사용자 기록과 반사실 실험에서는 추천이 만드는 '토끼굴'이 드물었다. 감사 연구에서도 동조성은 컸지만 극단성 증가는 작았다.",
    sources: ["ribeiro2020", "whittaker2021", "haroon2023", "hosseinmardi2021", "chen2023", "hosseinmardi2024", "ledwich2020"],
  },
  {
    key: "arousalWeight",
    name: "자극성 가중치",
    what: "사용자가 자극적인 영상을 많이 누를수록 자극적인 영상의 점수를 이만큼 더 올린다.",
    evidence: "contested",
    why: "분노·상대 진영 비난·도덕적 감정이 담긴 콘텐츠가 더 많이 공유되고, 참여도 기준 정렬이 이런 글을 증폭한다는 결과는 탄탄하다(SNS). 하지만 이 연구들은 트위터·페이스북 자료이고, 유튜브 추천에서 같은 크기로 작동하는지는 직접 확인되지 않았다.",
    sources: ["rathje2021", "brady2017", "milli2025"],
  },
  {
    key: "exploreSlots",
    name: "개인화 밖 칸",
    what: "피드 6칸 중 이 수만큼은 성향과 상관없이 인기·신규 영상으로 채운다.",
    evidence: "design",
    why: "실제 추천은 개인화 점수만으로 채우지 않고 신선도 같은 다른 신호도 쓴다. 추천만 따르면 오히려 덜 당파적이 된다는 결과도 있다. 하지만 '몇 칸'이라는 구조는 이 시뮬레이터가 단순화한 것이다.",
    sources: ["covington2016", "hosseinmardi2024"],
  },
  {
    key: "magnitude",
    name: "점수식과 피드 크기",
    what: "점수 = (추정 성향 비율 ÷ 그 성향 후보 수) × (1 + 자극성 가중치 × 자극성 선호 × 영상 자극성). 개인화 칸은 이 점수에 비례해 무작위로 뽑는다.",
    evidence: "design",
    why: "실제 유튜브는 수많은 신호를 쓰는 신경망이고 공개되지 않았다. 이 식은 '시청 기록에 비례한 추천 + 참여도 보너스'라는 구조만 남긴 교육용 단순화다.",
    sources: ["covington2016"],
  },
  {
    key: "symmetry",
    name: "진보와 보수의 대칭",
    what: "진보 쪽과 보수 쪽에 같은 수, 같은 자극성의 영상을 두고, 알고리즘도 양쪽에 똑같이 작동한다.",
    evidence: "design",
    why: "실제 연구는 비대칭을 보고하지만 방향이 엇갈린다(우파 쪽 증폭을 보고한 연구와 좌파 쪽 기울기를 보고한 연구가 함께 있다). 또 대부분 미국 자료다. 특정 진영을 겨냥한 교재가 되지 않도록 일부러 대칭으로 만들었다.",
    sources: ["haroon2023", "huszar2022", "ibrahim2023"],
  },
];

export interface Finding {
  text: string;
  sources: string[];
}

export const SHOWN: Finding[] = [
  { text: "추천은 시청 기록을 바탕으로 하고, 시청자 성향에 맞는 영상 쪽으로 기운다.", sources: ["covington2016", "haroon2023", "shin2021"] },
  { text: "분노, 상대 진영 비난, 도덕적 감정이 담긴 콘텐츠는 더 많이 공유된다(SNS 자료).", sources: ["rathje2021", "brady2017"] },
  { text: "참여도(클릭·반응) 기준 정렬은 사용자가 원한다고 답하지 않은 분열적 콘텐츠도 증폭한다(트위터).", sources: ["milli2025"] },
  { text: "반대 성향 노출을 줄이는 데는 알고리즘보다 사용자 자신의 선택이 더 크게 작용했다(페이스북).", sources: ["bakshy2015"] },
  { text: "극단주의 채널 시청은 소수에게 몰려 있다. 그 시간의 80%를 참가자 0.6%가 차지했다.", sources: ["chen2023"] },
  { text: "한국은 유튜브로 뉴스를 보는 비율이 높다. 응답자 50%, 전체 평균 30%.", sources: ["reuters2025"] },
];

export const CONTESTED: Finding[] = [
  { text: "추천이 사람들을 점점 더 극단적인 콘텐츠로 끌고 가는가(토끼굴)? 그렇다는 감사 연구와, 실제 기록에서는 드물다는 연구가 맞선다.", sources: ["ribeiro2020", "whittaker2021", "hosseinmardi2021", "chen2023", "hosseinmardi2024"] },
  { text: "추천이 어느 쪽으로 기울어 있는가? 우파 쪽 증폭을 보고한 연구와 좌파 쪽 기울기를 보고한 연구가 함께 있다.", sources: ["haroon2023", "huszar2022", "ibrahim2023"] },
  { text: "필터버블이 실제로 태도를 양극화하는가? 대규모 실험에서는 단기 효과가 거의 없었지만, 장기·누적 효과는 아직 모른다.", sources: ["liu2025", "nyhan2023"] },
  { text: "자극적 콘텐츠 증폭이 유튜브 추천에서도 SNS만큼 일어나는가? 직접 측정한 연구가 부족하다.", sources: ["milli2025", "haroon2023"] },
];
