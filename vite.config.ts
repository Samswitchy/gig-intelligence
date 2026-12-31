import { build, defineConfig } from "vite";
import { readdirSync } from "node:fs";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    react(),
    {
      name: "isolated-search-overlay",
      apply: "build",
      async buildStart() {
        // Chrome executeScript(files) needs a classic script with no module imports.
        const bundle = await build({
          configFile: false,
          publicDir: false,
          logLevel: "error",
          build: {
            write: false,
            minify: false,
            lib: {
              entry: "src/features/market/auto.js",
              formats: ["iife"],
              name: "GigOverlay",
            },
          },
        });
        const output = Array.isArray(bundle) ? bundle[0] : bundle;
        if (
          !("output" in output) ||
          output.output.length !== 1 ||
          output.output[0].type !== "chunk"
        )
          throw Error("Expected a single isolated overlay");
        const chunk = output.output[0];
        for (const id of Object.keys(chunk.modules)) this.addWatchFile(id);
        this.emitFile({
          type: "asset",
          fileName: "auto.js",
          source: chunk.code,
        });
      },
    },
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
