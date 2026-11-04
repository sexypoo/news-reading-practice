import type { ReactNode } from "react";
import { RULES } from "../lib/diagnose";
import { fmt, signed } from "../lib/format";
import { FREQ_HINT, FREQ_LABEL, FREQ_WEIGHT, SIDES, type DietResult } from "../lib/score";
import { GROUPS, type Answers } from "../lib/types";

/** 계산식을 그대로 공개하고, 지금 응답의 숫자를 대입해 보여 준다. */
export function Method({ r, answers }: { r: DietResult; answers: Answers }) {
  const sideW = SIDES.map((s) => fmt(r.sideShare[s] * r.ratedWeight, 1));
  const groupW = GROUPS.map((g) => r.groupWeight[g]);
  const selfLine =
    answers.selfPosition === null
      ? "자기 위치 응답 없음"
      : `차이 = ${answers.selfPosition} ÷ 2 − (${r.avgLean === null ? "?" : signed(r.avgLean)}) = ${r.gap === null ? "?" : signed(r.gap)}`;
  return (
    <section className="row" aria-labelledby="h-method">
      <h2 className="name">계산 방법</h2>
      <div className="body">
        <details>
          <summary id="h-method">내 숫자를 넣은 계산 과정</summary>
          <p className="small quiet" style={{ marginTop: 20, maxWidth: "34em" }}>
            모든 계산은 이 브라우저 안에서만 해요. 코드는 src/lib/score.ts와 src/lib/diagnose.ts에 있고, 단위 테스트(score.test.ts)로 검증해요.
          </p>
          <ol className="steps-method">
            <Step title="빈도와 가중치">
              <p>가중치는 대략 일주일에 며칠 보는지를 뜻해요. {FREQ_LABEL.map((l, i) => `${l}${FREQ_HINT[i] ? `(${FREQ_HINT[i]})` : ""} ${FREQ_WEIGHT[i]}`).join(", ")}.</p>
              <p className="mine">내 전체 가중치 합 W = {r.total}</p>
            </Step>
            <Step title="출처 분류">
              <p>근거 있음: 공통 기준으로 성향 값(−1, 0, +1)이 있는 언론사. 성향 계산에 넣어요.</p>
              <p>분류 없음: 언론사지만 확인된 근거가 없어 빼요.</p>
              <p>혼합(포털): 여러 언론사가 섞여 있어 빼요.</p>
              <p>분류 불가: 유튜브와 팟캐스트 채널처럼 근거 자료가 부족해 빼요. 내 느낌은 따로 계산해요.</p>
              <p>출처 불명: 커뮤니티, SNS, 메신저, 추천 피드. 빼고, ‘출처 불명’ 비율로 따로 세요.</p>
            </Step>
            <Step title="언론사 성향 값">
              <p>세 앱이 함께 쓰는 확정 기준이에요.</p>
              <p>
                방송은 한국갤럽 2025년 4분기 선호자 구성비로 d = (선호자 보수% − 진보%) − (전체 응답자 보수% − 진보%, +3%p)를 구해요. d가 +10%p보다 크면 보수(+1), −10%p보다 작으면 진보(−1), 그 사이면 중도(0)예요.
              </p>
              <p>신문, 통신, 인터넷 언론은 빅카인즈 2021–22 전문가 설문 분류를 쓰고, 없으면 문헌 분류를 써요. 진보는 −1, 보수는 +1, 목록에 없으면 분류 없음이에요.</p>
              <p>근거가 방향만 알려 주므로 세기는 쓰지 않아요. 자세한 출처는 ‘방법과 데이터’에 있어요.</p>
            </Step>
            <Step title="성향 위치">
              <p>위치 = Σ(성향 × 가중치) ÷ Σ(근거 있는 출처의 가중치). 범위는 −1(진보)부터 +1(보수)까지예요.</p>
              <p className="mine">{r.avgLean === null ? "근거 있는 출처 없음" : `${signed(r.avgLean * r.ratedWeight)} ÷ ${r.ratedWeight} = ${signed(r.avgLean)}`}</p>
              <p>이름은 위치 × 2를 절댓값 기준으로 반올림해 다섯 단계(진보, 중도진보, 중도, 중도보수, 보수)로 불러요. 진보와 보수를 똑같이 다뤄요.</p>
              <p>스스로 생각하는 위치(다섯 단계, −2부터 +2)는 2로 나눠 같은 척도에 놓아요.</p>
              <p className="mine">{selfLine}</p>
            </Step>
            <Step title="성향 균형">
              <p>진보(0보다 작음), 중도(0), 보수(0보다 큼) 세 묶음의 가중치 비율 p로 균형 = −Σ p × ln p ÷ ln 3 × 100을 구해요(정규화 섀넌 엔트로피). 한쪽만 보면 0, 세 쪽을 똑같이 보면 100, 진보와 보수만 반반이면 63이에요.</p>
              <p className="mine">
                가중치 진보 {sideW[0]}, 중도 {sideW[1]}, 보수 {sideW[2]}일 때 {r.balance ?? "–"}
              </p>
            </Step>
            <Step title="매체 다양성">
              <p>여섯 종류({GROUPS.join(", ")})의 가중치 비율로 다양성 = −Σ p × ln p ÷ ln 6 × 100을 구해요.</p>
              <p className="mine">
                가중치 {groupW.join(", ")}일 때 {r.variety ?? "–"}
              </p>
            </Step>
            <Step title="실질 매체 수">
              <p>exp(−Σ p × ln p), p는 출처 하나의 가중치 ÷ W예요. 똑같은 빈도로 n곳을 보면 n, 한 곳에 몰릴수록 1에 가까워요.</p>
              <p className="mine">{fmt(r.effectiveSources, 2)}곳</p>
            </Step>
            <Step title="비율">
              <p>출처 불명 = 출처 불명 가중치 ÷ W, 성향 판단 가능 = 근거 있는 가중치 ÷ W, 포털(혼합) = 포털 가중치 ÷ W.</p>
              <p className="mine">
                출처 불명 {fmt(r.unclearShare * 100, 1)}%, 성향 판단 가능 {fmt(r.coverage * 100, 1)}%, 포털 {fmt(r.aggregatorShare * 100, 1)}%
              </p>
            </Step>
            <Step title="진단 규칙">
              <p>해당하는 것만 결과에 보여 줘요.</p>
              <ul style={{ paddingLeft: "1.1em", display: "grid", gap: 6 }}>
                {RULES.map((x) => (
                  <li key={x}>{x}</li>
                ))}
              </ul>
            </Step>
          </ol>
          <p className="small quiet" style={{ marginTop: 32, maxWidth: "34em" }}>
            한계가 있어요. 빈도는 스스로 떠올린 값이라 실제와 다를 수 있고, 한 언론사 안에서도 기사와 칼럼마다 논조가 달라요. 점수는 ‘좋은 식단’의 정답이 아니라 내 습관을 돌아보는 거울이에요.
          </p>
        </details>
      </div>
    </section>
  );
}

function Step({ title, children }: { title: string; children: ReactNode }) {
  return (
    <li>
      <h3 style={{ fontSize: "var(--fs-m)", fontWeight: 600 }}>{title}</h3>
      <div className="f">{children}</div>
    </li>
  );
}
