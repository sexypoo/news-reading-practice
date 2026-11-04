import { useState } from "react";
import { LEAN_IS_DRAFT } from "../lib/data";
import type { DietResult } from "../lib/score";
import { encodeAnswers } from "../lib/share";
import { drawShareImage } from "../lib/shareImage";
import type { Answers } from "../lib/types";

export function ShareBar({ answers, r }: { answers: Answers; r: DietResult }) {
  const [msg, setMsg] = useState("");
  const [preview, setPreview] = useState<string | null>(null);
  const link = `${location.origin}${location.pathname}#${encodeAnswers(answers)}`;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setMsg("링크를 복사했어요.");
    } catch {
      setMsg("복사하지 못했어요. 아래 주소를 직접 복사해 주세요.");
    }
  };

  const makeImage = async () => {
    const cv = await drawShareImage(r, answers.selfPosition, LEAN_IS_DRAFT, location.host || "news-diet");
    const blob = await new Promise<Blob | null>((res) => cv.toBlob(res, "image/png"));
    if (!blob) return setMsg("이미지를 만들지 못했어요.");
    const file = new File([blob], "news-diet.png", { type: "image/png" });
    setPreview(URL.createObjectURL(blob));
    // 휴대폰에서는 시스템 공유 시트로, 아니면 파일로 저장한다. 서버 업로드는 없다.
    if (navigator.canShare?.({ files: [file] })) {
      try {
        await navigator.share({ files: [file], title: "내 뉴스 식단 진단" });
        setMsg("공유 창을 열었어요.");
        return;
      } catch {
        /* 사용자가 취소하면 저장으로 넘어간다 */
      }
    }
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "news-diet.png";
    a.click();
    setMsg("이미지를 저장했어요.");
  };

  return (
    <section className="row" aria-labelledby="h-share">
      <h2 className="name" id="h-share">
        결과 공유
      </h2>
      <div className="body">
        <div className="block" style={{ gap: 12 }}>
          <div className="actions">
            <button className="btn primary" onClick={makeImage}>
              이미지로 저장하기
            </button>
            <button className="btn quiet" onClick={copyLink}>
              링크 복사
            </button>
          </div>
          <p className="toast" role="status" aria-live="polite">
            {msg}
          </p>
        </div>
        <ul className="list" style={{ maxWidth: "40em" }}>
          <li className="small quiet">이미지에는 점수와 비율만 들어가고, 고른 매체 이름은 들어가지 않아요. 휴대폰에서는 공유 창이 열려요.</li>
          <li className="small quiet">링크에는 고른 매체와 빈도가 주소의 # 뒤에 담겨요. # 뒤는 서버로 전송되지 않고 링크를 연 사람의 브라우저에서 다시 계산되지만, 링크를 받은 사람은 내용을 볼 수 있어요.</li>
        </ul>
        {preview && <img className="share-preview" src={preview} alt="공유용 결과 이미지 미리보기. 식단 위치, 점수 네 개, 성향과 매체 종류 막대" width={360} height={450} />}
      </div>
    </section>
  );
}
