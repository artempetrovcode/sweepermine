import { defineConfig } from "vite";

export default defineConfig({
  root: "frontend",
  // Relative asset paths so the build works under GitHub Pages' /<repo>/ subpath.
  base: "./",
  build: {
    outDir: "../dist/frontend",
    emptyOutDir: true,
  },
});
