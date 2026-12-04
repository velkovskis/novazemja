import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  root: "src/web",
  plugins: [react()],
  // `bun run start` serves the Соба WebSocket; in dev, Vite forwards /ws to it.
  server: { proxy: { "/ws": { target: `ws://localhost:${process.env.PORT ?? 3000}`, ws: true } } },
  build: { outDir: "../../dist", emptyOutDir: true },
});
