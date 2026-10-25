// 브라우저 저장소는 막혀 있을 수 있다(사생활 보호 모드 등). 실패해도 앱은 그대로 동작해야 한다.
export const store = {
  get(key: string): string | null { try { return localStorage.getItem(key); } catch { return null; } },
  set(key: string, value: string) { try { localStorage.setItem(key, value); } catch { /* 저장 못 해도 무시 */ } },
};
