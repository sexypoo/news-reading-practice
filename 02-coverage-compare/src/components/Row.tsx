// 3:9 비대칭 격자 한 줄: 왼쪽 좁은 칸에 구역 이름, 오른쪽 넓은 칸에 내용.
export function Row({ name, id, children }: { name: string; id?: string; children: React.ReactNode }) {
  const nameId = id ? `${id}-name` : undefined;
  return (
    <section className="row" id={id} aria-labelledby={nameId}>
      <h2 className="row-name" id={nameId}>{name}</h2>
      <div className="row-body">{children}</div>
    </section>
  );
}
