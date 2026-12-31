import { defineConfig } from "vite";
import { readdirSync } from "node:fs";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "watch-extension-assets",
      buildStart() {
        for (const asset of readdirSync("public"))
          this.addWatchFile("public/" + asset);
      },
    },
  ],
  base: "./",
  server: {
    watch: process.env.GIG_POLL
      ? { usePolling: true, interval: 500 }
      : undefined,
    port: 5173,
    strictPort: true,
  },
});
