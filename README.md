# sweepermine

## Setup

```bash
pnpm install
cp .sandcastle/.env.example .sandcastle/.env   # then add ANTHROPIC_API_KEY and GH_TOKEN
```

## Scripts

- `pnpm run typecheck` – TypeScript check
- `pnpm run test` – Vitest
- `pnpm run sandcastle` – run the Sandcastle agent loop in Docker against open GitHub issues
- `pnpm run sandcastle:interactive` – interactive session without a sandbox
- `pnpm run dev` – Vite dev server for all frontends (open `http://localhost:5173/<app>/`)
- `pnpm run build` – build all frontends into `dist/frontends/<app>/`
- `pnpm run preview` – serve the built frontends locally
- `pnpm run server:dev` – run the server from `src/index.ts`, restarting on changes
- `pnpm run server:start` – run the server from `src/index.ts`

## Frontends

Each directory `frontends/<app>/` containing an `index.html` is a separate, framework-free app.
Pushing to `main` deploys all of them to GitHub Pages at `https://artempetrovcode.github.io/sweepermine/<app>/`.
To add one, create `frontends/<app>/index.html` (plus any scripts it loads) — no config changes needed.
The site root (`/sweepermine/`) is a generated page linking to every app, labelled by each app's `<title>`.
