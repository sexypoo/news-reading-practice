import { useEffect, useState } from "react";
import { LEAN_IS_DRAFT } from "../lib/data";
import type { DietResult } from "../lib/score";
import { encodeAnswers } from "../lib/share";
import { drawShareImage } from "../lib/shareImage";
import type { Answers } from "../lib/types";

interface Ready {
  key: string;
  file: File;
  url: string;
}

export function ShareBar({ answers, r }: { answers: Answers; r: DietResult }) {
  const [msg, setMsg] = useState("");
  // 자기 정치 성향은 기본으로 빼고, 넣고 싶은 사람만 직접 켠다.
  const [includeSelf, setIncludeSelf] = useState(false);
  const [image, setImage] = useState<Ready | null>(null);
  const hasSelf = answers.selfPosition !== null || Object.keys(answers.selfRated).length > 0;
  const withSelf = includeSelf && hasSelf;
  const key = `${encodeAnswers(answers)}|${withSelf}`;
  const link = `${location.origin}${location.pathname}#${encodeAnswers(answers, { includeSelf: withSelf })}`;
  const canShareFiles = typeof navigator.canShare === "function" && !!image && navigator.canShare({ files: [image.file] });

  // 이미지를 미리 만들어 둔다. 클릭 순간에 글꼴을 기다리면 브라우저의 사용자 동작 허용 시간이 지나
  // 공유나 저장이 막힐 수 있기 때문이다. 이전 이미지 주소는 바로 해제한다.
  useEffect(() => {
    let alive = true;
    let made: string | null = null;
    (async () => {
      const cv = await drawShareImage(r, withSelf ? answers.selfPosition : null, LEAN_IS_DRAFT, location.host || "news-diet");
      const blob = await new Promise<Blob | null>((res) => cv.toBlob(res, "image/png"));
      if (!alive || !blob) return;
      made = URL.createObjectURL(blob);
      setImage({ key, file: new File([blob], "news-diet.png", { type: "image/png" }), url: made });
    })();
    return () => {
      alive = false;
      if (made) URL.revokeObjectURL(made);
    };
  }, [key, r, withSelf, answers.selfPosition]);
  const ready = image && image.key === key ? image : null;

  const copyLink = async () => {
    try {
      await navigator.clipboard.writeText(link);
      setMsg("링크를 복사했어요.");
    } catch {
      setMsg("복사하지 못했어요. 브라우저 주소를 직접 복사해 주세요.");
    }
  };

  const save = () => {
    if (!ready) return;
    const a = document.createElement("a");
    a.href = ready.url;
    a.download = ready.file.name;
    a.click();
    setMsg("이미지를 저장했어요.");
  };

  const share = async () => {
    if (!ready) return;
    try {
      await navigator.share({ files: [ready.file], title: "내 뉴스 식단 진단" });
      setMsg("공유했어요.");
    } catch (e) {
      // 공유 창을 닫으면 아무것도 저장하지 않는다.
      setMsg(e instanceof DOMException && e.name === "AbortError" ? "공유를 취소했어요." : "공유하지 못했어요. 이미지로 저장해 보세요.");
    }
  };

  return (
    <section className="row" aria-labelledby="h-share">
      <h2 className="name" id="h-share">
        결과 공유
      </h2>
      <div className="body">
        <div className="block" style={{ gap: 16 }}>
          {hasSelf && (
            <label className="check">
              <input type="checkbox" checked={includeSelf} onChange={(e) => setIncludeSelf(e.target.checked)} />
              <span>내 정치 성향도 함께 공유하기</span>
            </label>
          )}
          <div className="actions">
            <button className="btn primary" onClick={save} disabled={!ready}>
              {ready ? "이미지 저장" : "이미지 준비 중"}
            </button>
            {canShareFiles && (
              <button className="btn quiet" onClick={share} disabled={!ready}>
                공유하기
              </button>
            )}
            <button className="btn quiet" onClick={copyLink}>
              링크 복사
            </button>
          </div>
          <p className="toast" role="status" aria-live="polite">
            {msg}
          </p>
        </div>
        <ul className="list" style={{ maxWidth: "40em" }}>
          <li className="small quiet">
            이미지에는 식단 위치, 점수 네 개, 성향과 매체 종류 비율이 들어가고 고른 매체 이름은 들어가지 않아요.
            {withSelf ? " 지금은 스스로 생각하는 내 위치도 함께 들어가요." : " 스스로 생각하는 내 위치는 넣지 않았어요."}
          </li>
          <li className="small quiet">
            링크에는 고른 매체와 빈도가 주소의 # 뒤에 담겨요.
            {withSelf ? " 지금은 스스로 생각하는 내 위치와 유튜브, 팟캐스트에 매긴 내 느낌도 함께 담겨요." : " 스스로 생각하는 내 위치와 내 느낌은 담지 않았어요."} # 뒤는 서버로 전송되지 않고
            링크를 연 사람의 브라우저에서 다시 계산되지만, 링크를 받은 사람은 담긴 내용을 볼 수 있어요.
          </li>
        </ul>
        {ready && <img className="share-preview" src={ready.url} alt="공유할 결과 이미지 미리보기" width={360} height={450} />}
      </div>
    </section>
  );
}
