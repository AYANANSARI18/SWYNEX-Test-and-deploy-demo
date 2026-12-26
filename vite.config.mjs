import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

export default defineConfig(({ mode }) => ({
  root: mode === "test" ? "." : "client",
  plugins: [react()],
  build: { outDir: "../dist", emptyOutDir: true },
}));
