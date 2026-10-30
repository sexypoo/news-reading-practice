import { RULES } from "../lib/diagnose";
import { FREQ_HINT, FREQ_LABEL, FREQ_WEIGHT, SIDES, type DietResult } from "../lib/score";
import { GROUPS, type Answers } from "../lib/types";
import { fmt } from "./ui";

/** 계산식을 그대로 공개하고, 지금 응답의 숫자를 대입해 보여 준다. */
export function Method({ r, answers }: { r: DietResult; answers: Answers }) {
  const sideW = SIDES.map((s) => fmt(r.sideShare[s] * r.ratedWeight, 1));
  const groupW = GROUPS.map((g) => r.groupWeight[g]);
  const selfLine = answers.selfPosition === null ? "자기 위치 응답 없음" : `차이 = ${answers.selfPosition} ÷ 2 − ${r.avgLean === null ? "?" : fmt(r.avgLean)} = ${r.gap === null ? "?" : fmt(r.gap)}`;
  return (
    <section className="panel" aria-labelledby="h-method">
      <details>
        <summary id="h-method">계산 방법 (내 숫자 대입)</summary>
        <div className="stack">
          <p className="small">
            모든 계산은 이 브라우저 안에서만 해요. 코드는 <code>src/lib/score.ts</code>, <code>src/lib/diagnose.ts</code>에 있고 단위 테스트(<code>score.test.ts</code>)로 검증해요.
          </p>
          <h4 className="label">1. 빈도 → 가중치 (대략 주당 이용 일수)</h4>
          <div className="formula">{FREQ_LABEL.map((l, i) => `${l}${FREQ_HINT[i] ? `(${FREQ_HINT[i]})` : ""} = ${FREQ_WEIGHT[i]}`).join("   ")}{"\n"}전체 가중치 합 W = {r.total}</div>

          <h4 className="label">2. 출처 분류</h4>
          <div className="formula">
            근거 있음: 공통 기준으로 성향 값(−1·0·+1)이 있는 언론사 → 성향 계산에 포함{"\n"}
            분류 없음: 언론사지만 확인된 근거가 없음 → 제외{"\n"}
            혼합(포털): 여러 언론사가 섞여 있음 → 제외{"\n"}
            분류 불가: 유튜브·팟캐스트 채널 등 근거 자료 부족 → 제외(내 느낌은 따로){"\n"}
            출처 불명: 커뮤니티·SNS·메신저·추천 피드 → 제외, '출처 불명' 비율로 따로 셈
          </div>

          <h4 className="label">2-1. 언론사 성향 값 (세 앱 공통 확정 기준)</h4>
          <div className="formula">
            방송: 한국갤럽 2025년 4분기 선호자 구성비로{"\n"}  d = (선호자 보수% − 진보%) − (전체 응답자 보수% − 진보% = +3%p){"\n"}  d &gt; +10%p → 보수(+1) · d &lt; −10%p → 진보(−1) · 그 사이 → 중도(0){"\n"}
            신문·통신·인터넷: 빅카인즈 2021–22 전문가 설문 분류(없으면 문헌 분류){"\n"}  진보 → −1 · 보수 → +1 · 목록에 없음 → 분류 없음{"\n"}
            근거가 방향만 알려 주므로 세기는 쓰지 않음. 자세한 출처는 ‘방법과 데이터’
          </div>

          <h4 className="label">3. 성향 위치</h4>
          <div className="formula">
            위치 = Σ(성향 × 가중치) ÷ Σ(근거 있는 출처의 가중치), 범위 −1(진보) ~ +1(보수){"\n"}= {r.avgLean === null ? "근거 있는 출처 없음" : `${fmt(r.avgLean * r.ratedWeight, 2)} ÷ ${r.ratedWeight} = ${fmt(r.avgLean)}`}
            {"\n"}이름: 위치 × 2를 절댓값 기준으로 반올림해 다섯 단계(진보·중도진보·중도·중도보수·보수)로, 진보·보수 대칭{"\n"}스스로 생각하는 위치(다섯 단계 −2~+2)는 ÷2 해서 같은 척도에 놓음
            {"\n"}
            {selfLine}
          </div>

          <h4 className="label">4. 성향 균형 (0~100)</h4>
          <div className="formula">
            진보(&lt;0)·중도(0)·보수(&gt;0) 세 묶음의 가중치 비율 p로{"\n"}균형 = −Σ p·ln p ÷ ln 3 × 100   (정규화 섀넌 엔트로피){"\n"}
            가중치 [진보, 중도, 보수] = [{sideW.join(", ")}] → {r.balance ?? "–"}
            {"\n"}한쪽만 보면 0, 세 쪽을 똑같이 보면 100, 진보·보수만 반반이면 63
          </div>

          <h4 className="label">5. 매체 다양성 (0~100)</h4>
          <div className="formula">
            여섯 종류 [{GROUPS.join(", ")}]{"\n"}가중치 = [{groupW.join(", ")}]{"\n"}다양성 = −Σ p·ln p ÷ ln 6 × 100 = {r.variety ?? "–"}
          </div>

          <h4 className="label">6. 실질 매체 수</h4>
          <div className="formula">exp(−Σ p·ln p), p = 출처 하나의 가중치 ÷ W = {fmt(r.effectiveSources, 2)}{"\n"}똑같은 빈도로 n곳을 보면 n, 한 곳에 몰릴수록 1에 가까움</div>

          <h4 className="label">7. 비율</h4>
          <div className="formula">
            출처 불명 = 출처 불명 가중치 ÷ W = {fmt(r.unclearShare * 100, 1)}%{"\n"}성향 판단 가능 = 근거 있는 가중치 ÷ W = {fmt(r.coverage * 100, 1)}%{"\n"}포털(혼합) = {fmt(r.aggregatorShare * 100, 1)}%
          </div>

          <h4 className="label">8. 진단 규칙 (해당하는 것만 표시)</h4>
          <ul className="small" style={{ margin: 0, paddingLeft: 20 }}>
            {RULES.map((x) => (
              <li key={x}>{x}</li>
            ))}
          </ul>
          <p className="muted small">한계: 빈도는 스스로 떠올린 값이라 실제와 다를 수 있고, 한 언론사 안에서도 기사·칼럼마다 논조가 달라요. 점수는 ‘좋은 식단’의 정답이 아니라 내 습관을 돌아보는 거울이에요.</p>
        </div>
      </details>
    </section>
  );
}
