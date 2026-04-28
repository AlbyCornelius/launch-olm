import { defineConfig } from "astro/config";
import react from "@astrojs/react";

export default defineConfig({
  site: "https://launch-olm.com",
  base: process.env.OLM_BASE_PATH ?? "/",
  output: "static",
  outDir: "dist",
  build: {
    format: "file",
  },
  integrations: [react()],
  vite: {
    build: {
      sourcemap: process.env.OLM_ENABLE_SOURCEMAPS === "1",
    },
  },
});
