# Frontends

Static, framework-free apps (plain HTML + TypeScript), built with Vite and deployed to GitHub Pages.

- One app per folder: `frontends/<app>/index.html` is the entry. Adding a folder with an `index.html` is all it takes; `vite.config.ts` discovers apps automatically. Don't add frameworks.
- Build: `pnpm run build` → `dist/frontends/<app>/`, with shared assets in `dist/frontends/assets/`. Dev: `pnpm run dev` → `http://localhost:5173/<app>/`.
- Deploy: `.github/workflows/deploy-pages.yml` builds and publishes `dist/frontends` on every push to `main`. Each app is served at `https://artempetrovcode.github.io/sweepermine/<app>/`.
- Paths must stay relative (`base: "./"`, `./main.ts`, `./other/`): the site lives under `/sweepermine/`, so a root-absolute `/...` path breaks.
- The site root is a generated index titled "frontends" listing every app by its folder name, made by the `appsIndex` plugin in `vite.config.ts`. Don't create `frontends/index.html`.
- Each app's `.ts` files are separate modules (`moduleDetection: "force"` in `tsconfig.json`), so apps can't clash over global names. `DOM` types are enabled.
