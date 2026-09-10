import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { cloudflare } from "@cloudflare/vite-plugin";

// `vite build --mode vercel` builds only the client: on Vercel the worker is
// served from api/ as a function. Every other mode lets the Cloudflare plugin
// build both the client and the worker.
export default defineConfig(({ mode }) => {
  const onVercel = mode === "vercel";
  return {
    plugins: onVercel ? [react()] : [react(), cloudflare()],
    build: onVercel ? { outDir: "dist/client", emptyOutDir: true } : undefined,
  };
});
