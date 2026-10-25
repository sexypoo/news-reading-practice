import { PRESETS } from "../model/presets";
import { ASSUMPTIONS, CONTESTED, EVIDENCE_LABEL, SHOWN, SOURCES, SOURCE_BY_ID } from "../model/research";
import type { Finding } from "../model/research";
import type { ModelParams } from "../model/types";

function Cites({ ids }: { ids: string[] }) {
  return (
    <span className="cites">
      {ids.map((id, i) => (
        <span key={id}>
          {i > 0 && ", "}
          <a href={`#src-${id}`}>{SOURCE_BY_ID[id].short}</a>
        </span>
      ))}
    </span>
  );
}

const value = (p: ModelParams, key: string) => (key in p ? String(p[key as keyof ModelParams]) : "같음");

export function Assumptions({ current }: { current: ModelParams }) {
  return (
    <div className="scroll">
      <table className="assume">
        <thead>
          <tr>
            <th scope="col">가정</th>
            <th scope="col">강한</th>
            <th scope="col">약한</th>
            <th scope="col">지금</th>
            <th scope="col">근거 수준과 출처</th>
          </tr>
        </thead>
        <tbody>
          {ASSUMPTIONS.map((a) => (
            <tr key={a.key}>
              <th scope="row"><b>{a.name}</b><p className="muted">{a.what}</p></th>
              <td className="num">{value(PRESETS.rabbit.params, a.key)}</td>
              <td className="num">{value(PRESETS.audit.params, a.key)}</td>
              <td className="num">{value(current, a.key)}</td>
              <td>
                <span className={`ev ev-${a.evidence}`}>{EVIDENCE_LABEL[a.evidence]}</span>
                <p>{a.why}</p>
                <Cites ids={a.sources} />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function List({ items }: { items: Finding[] }) {
  return (
    <ul className="insights">
      {items.map((f) => (
        <li key={f.text}>{f.text} <Cites ids={f.sources} /></li>
      ))}
    </ul>
  );
}

export function Findings() {
  return (
    <div className="two">
      <div className="panel">
        <h3><span className="ev ev-shown">연구가 보여 준 것</span></h3>
        <List items={SHOWN} />
      </div>
      <div className="panel">
        <h3><span className="ev ev-contested">아직 논쟁 중인 것</span></h3>
        <List items={CONTESTED} />
      </div>
    </div>
  );
}

export function References() {
  return (
    <ol className="refs">
      {SOURCES.map((s) => (
        <li key={s.id} id={`src-${s.id}`} tabIndex={-1}>
          <p>{s.cite} <a href={s.url} target="_blank" rel="noreferrer">{s.url.replace("https://", "")}</a></p>
          <p className="muted">{s.finding}</p>
        </li>
      ))}
    </ol>
  );
}
