# DocPrep frontend

React, TypeScript, Vite, Tailwind. Follows the mockup in `01_plan/mockup/` and the contract in `01_plan/plan.md`.

```
npm install
npm run dev                         # scripted mock, no backend needed
VITE_PROVIDER=backend npm run dev   # talks to the FastAPI backend on localhost:8000 (/api is proxied)
npm run build                       # static files in dist/
```

- `?clinic=unknown` in the URL shows the landing screen without a recognised clinic.
- `src/provider/` is the only place that talks to a model: `MockProvider` (scripted) and `BackendProvider` (`/api/*`).
- `src/useSession.ts` holds all state and logic; screens and components only render the `session` prop.
- The font is bundled (`@fontsource-variable/inter`); nothing loads from a CDN, so the UI works offline.
