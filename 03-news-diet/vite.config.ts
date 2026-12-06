import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// base "./": Vercel(루트)과 GitHub Pages(하위 경로) 어디에 올려도 그대로 동작하도록 상대 경로로 빌드한다.
export default defineConfig({
  base: "./",
  plugins: [react()],
});
