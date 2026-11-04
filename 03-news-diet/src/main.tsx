import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
// Pretendard 하나만, 번들에 포함해 외부로 폰트 요청을 보내지 않는다.
import "pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css";
import "./index.css";
import App from "./App";

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
