import { useEffect, useState } from "react";

/** 형광펜이 왼쪽에서 칠해지도록, 공개 직후 한 프레임(과 delay) 뒤에 true가 된다. */
export function usePainted(revealed: boolean, delay = 0) {
  const [painted, setPainted] = useState(false);
  useEffect(() => {
    if (!revealed) return;
    let raf = 0;
    const t = window.setTimeout(() => { raf = requestAnimationFrame(() => setPainted(true)); }, delay);
    return () => { window.clearTimeout(t); cancelAnimationFrame(raf); setPainted(false); };
  }, [revealed, delay]);
  return revealed && painted;
}
