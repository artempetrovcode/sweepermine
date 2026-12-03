import { existsSync, readdirSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig, type Plugin } from "vite";

const root = resolve(import.meta.dirname, "frontends");

// Every frontends/<app>/index.html is an app; it builds to dist/frontends/<app>/
// and is served at /<repo>/<app>/ on GitHub Pages.
const apps = readdirSync(root, { withFileTypes: true })
  .filter(
    (entry) =>
      entry.isDirectory() && existsSync(resolve(root, entry.name, "index.html"))
  )
  .map((entry) => entry.name)
  .sort();

const input = Object.fromEntries(
  apps.map((app) => [app, resolve(root, app, "index.html")])
);

const escapeHtml = (text: string) =>
  text.replace(
    /[&<>"']/g,
    (char) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[
        char
      ]!
  );

// Generates the root index.html linking to every app. It is never written to
// frontends/: it is emitted at build time and served by the dev server at "/".
const renderIndex = () => `<!doctype html>
<html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>frontends</title>
  </head>
  <body>
    <h1>frontends</h1>
    <ul>
${apps
  .map(
    (app) =>
      `      <li><a href="./${encodeURIComponent(app)}/">${escapeHtml(app)}</a></li>`
  )
  .join("\n")}
    </ul>
  </body>
</html>
`;

const appsIndex = (): Plugin => ({
  name: "apps-index",
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url !== "/" && req.url !== "/index.html") return next();
      res.setHeader("Content-Type", "text/html; charset=utf-8");
      res.end(renderIndex());
    });
  },
  generateBundle() {
    this.emitFile({
      type: "asset",
      fileName: "index.html",
      source: renderIndex(),
    });
  },
});

export default defineConfig({
  root,
  // Relative asset paths so the build works under GitHub Pages' /<repo>/ subpath.
  base: "./",
  plugins: [appsIndex()],
  build: {
    outDir: resolve(import.meta.dirname, "dist/frontends"),
    emptyOutDir: true,
    rollupOptions: { input },
  },
});
