import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "watch-extension-assets",
      buildStart() {
        this.addWatchFile("public/manifest.json");
        this.addWatchFile("public/background.js");
      },
    },
  ],
  base: "./",
  server: { port: 5173, strictPort: true },
});
