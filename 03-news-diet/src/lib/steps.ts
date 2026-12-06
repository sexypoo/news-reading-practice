import type { Group } from "./types";

/** 설문 단계: 한 화면에 질문 하나. */
export interface Step {
  id: string;
  title: string;
  desc: string;
  group?: Group;
}

export const STEPS: Step[] = [
  { id: "portal", group: "포털", title: "포털에서 뉴스를 얼마나 보나요?", desc: "어느 언론사 기사인지 크게 신경 쓰지 않고 포털 화면에서 뉴스를 훑어보는 경우예요." },
  { id: "paper", group: "신문과 통신", title: "신문사와 통신사 기사는 얼마나 읽나요?", desc: "종이, 웹, 앱, 포털 어디서든 ‘이 언론사 기사’라고 알고 읽는 경우를 골라 주세요." },
  { id: "tv", group: "방송", title: "방송 뉴스는 얼마나 보나요?", desc: "TV, 웹, 앱, 클립 영상 어디서든 이 방송사 뉴스를 보는 빈도예요." },
  { id: "web", group: "인터넷 언론", title: "인터넷 언론은 얼마나 읽나요?", desc: "인터넷으로만 기사를 내는 언론사예요." },
  { id: "video", group: "유튜브와 팟캐스트", title: "유튜브, 팟캐스트, 라디오로는 얼마나 듣고 보나요?", desc: "채널마다 성향 근거 자료가 부족해 성향 계산에서는 빼요. 원하면 내 느낌을 따로 적을 수 있어요." },
  { id: "social", group: "커뮤니티와 SNS", title: "커뮤니티, SNS, 메신저로는 얼마나 접하나요?", desc: "원래 어느 매체 기사인지 확인하기 어려운 경로예요." },
  { id: "self", title: "나는 스스로를 어디쯤이라고 생각하나요?", desc: "결과를 보기 전에 먼저 답해 주세요. 결과를 본 뒤에 답하면 결과에 끌려가기 쉬워요." },
];
