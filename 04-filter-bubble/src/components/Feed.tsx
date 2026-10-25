import { HOT_THRESHOLD } from "../model/pool";
import type { FeedItem, Video } from "../model/types";
import { LEAN_CLASS, LEAN_NAME, sideClass } from "../labels";

interface Props {
  feed: FeedItem[];
  showLean: boolean;
  disabled: boolean;
  onPick: (v: Video) => void;
}

export function Feed({ feed, showLean, disabled, onPick }: Props) {
  return (
    <ul className="feed" aria-label="추천 영상 6개">
      {feed.map(({ video: v, explore }) => {
        const hot = v.hot >= HOT_THRESHOLD;
        const desc = [hot ? "자극적 썸네일" : "일반 썸네일", showLean ? `성향 ${LEAN_NAME[v.lean]}` : null, explore ? "개인화 밖 추천" : null, `조회수 ${v.views}만 회`]
          .filter(Boolean)
          .join(", ");
        return (
          <li key={v.id}>
            <button className="video" type="button" disabled={disabled} onClick={() => onPick(v)} aria-label={`${v.title}. ${desc}`}>
              <div className={`thumb ${showLean ? `th-${LEAN_CLASS[v.lean]}` : "th-off"} ${hot ? "hot" : ""}`} aria-hidden="true">
                <span>{v.title}</span>
                <span className="views">조회수 {v.views}만</span>
              </div>
              <div className="cap" aria-hidden="true">
                <p>{v.title}</p>
                <div className="row meta">
                  <span>{hot ? "자극적 썸네일" : "일반"}</span>
                  <span className="row tags">
                    {explore && <span className="tag">개인화 밖</span>}
                    {showLean && <span className={`chip ${sideClass(v.lean)}`}>{LEAN_NAME[v.lean]}</span>}
                  </span>
                </div>
              </div>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
