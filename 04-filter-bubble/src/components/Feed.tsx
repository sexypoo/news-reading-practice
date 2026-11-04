import { HOT_THRESHOLD } from "../model/pool";
import type { FeedItem, Video } from "../model/types";
import { LEAN_CLASS, LEAN_NAME } from "../labels";

interface Props {
  feed: FeedItem[];
  showLean: boolean;
  disabled: boolean;
  onPick: (v: Video) => void;
}

/** 가상 재생 시간. 화면을 실제 피드처럼 보이게 하는 장식이며 모델과는 관계없다 */
const duration = (id: number) => `${4 + ((id * 7) % 19)}:${String((id * 23) % 60).padStart(2, "0")}`;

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
              <span className={`thumb ${hot ? "hot" : ""}`} aria-hidden="true">
                <span className="thumb-text">{v.title}</span>
                <span className="time">{duration(v.id)}</span>
                {showLean && <span className={`strip sw-${LEAN_CLASS[v.lean]}`} />}
              </span>
              <span className="title" aria-hidden="true">{v.title}</span>
              <span className="meta" aria-hidden="true">
                {showLean && <span className={`lean ${LEAN_CLASS[v.lean]}`}>{LEAN_NAME[v.lean]}</span>}
                <span>조회수 {v.views}만회</span>
                {hot && <span>자극적 썸네일</span>}
                {explore && <span>개인화 밖 추천</span>}
              </span>
            </button>
          </li>
        );
      })}
    </ul>
  );
}
