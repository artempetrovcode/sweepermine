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
