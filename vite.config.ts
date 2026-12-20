import { fileURLToPath, URL } from "node:url";
import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

// https://vite.dev/config/
export default defineConfig({
  // Set VITE_BASE=./ when hosting the site inside a sub-folder (e.g. static preview).
  base: process.env.VITE_BASE ?? "/",
  plugins: [react(), tailwindcss()],
  // React + Framer Motion + Router is ~170 kB gzipped; fine for a two-page site.
  build: { chunkSizeWarningLimit: 600 },
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
});
