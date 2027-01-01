# AGENTS.md

npm workspaces monorepo (Node >= 24, one root `package-lock.json`): `frontend/` is a SvelteKit static SPA, `infra/` is Pulumi code plus the AWS Lambda handlers it deploys, `docs/` is a VitePress site run from root scripts.

## Commands

Run from the repo root.

| Task | Frontend | Infra |
| --- | --- | --- |
| Types | `npm run check -w frontend` | `npm run check-types -w infra` |
| Lint (Prettier + ESLint) | `npm run lint -w frontend` | `npm run lint -w infra` |
| Unit tests | `npm run test:unit -w frontend` | `npm test -w infra` |
| Single test file | `npm run test:unit -w frontend -- tests/unit/lib/services/rest.test.ts` | `npm test -w infra -- tests/lib/RestApi.test.ts` |
| Fix formatting | `npm run format -w frontend` | `npm run format -w infra` |

- Use root `npm run check-all` to run type check, lint, and tests as a full "sanity check" after making changes.
- E2e builds the app and serves it on port 3001, but calls the real AWS `dev` backend and creates rooms there. It needs the gitignored `frontend/.env.production`, which `deploy-dev.sh` writes along with `.env.development`.
- If checks fail in files you haven't touched, run `npm ls --depth=0`. `invalid` entries mean `node_modules` doesn't match the manifests; fix with `npm ci`.

## Deployment

- There is no local backend. `npm run dev -w frontend` also uses the AWS `dev` stack.
- `bootstrap.sh` and `deploy-dev.sh` run `pulumi up --yes` against real AWS. Don't run them, or any `pulumi up`, unless asked.
- CI deploys PRs to the shared QA site. Merging to `main` deploys straight to production, with no e2e run.

## Frontend

- Import with `#lib/...` and `#routes/...` (`imports` in `frontend/package.json`), including the file extension: `#lib/services/rest.ts`. `$lib` and `$routes` are no longer used.
- SvelteKit config is in `vite.config.js`. SvelteKit 3 rejects a `svelte.config.js`.
- Use Svelte 5 runes, callback props and `$app/state`. `createEventDispatcher` in `BottomHostControls.svelte` is a leftover, not a pattern to copy.
- Style with Tailwind classes, using the `Tg*` components in `src/lib/components/base/` before raw HTML elements. Allowed colors and their meanings are in `docs/context/frontend/colors.md`.
- Make HTTP calls through `src/lib/services/rest.ts`, not `fetch`. Its errors are turned into error pages by the unhandled rejection handler in `+layout.svelte`.
- Formatting differs by package: frontend uses tabs, single quotes and width 115 (despite `.editorconfig`); infra uses Prettier defaults.

## Backend

- Room activity (subscribe, join, vote, reveal, etc.) goes over WebSockets: `infra/lib/lambda/websockets/Main.ts`, called from `frontend/src/lib/services/websockets.ts`. REST (`infra/lib/lambda/rest/Router.ts`) only has `GET /status`, `POST /rooms` and `DELETE /rooms/:id`.
- In `frontend/src/lib/services/rooms.ts`, `getRoom`, `joinRoom`, `setIsRevealed` and `vote` are unused and call REST routes that don't exist.
- `frontend` and `infra` define room and user types separately. Change both, plus `docs/reference/api.md`, when messages change.
- Handlers are created by factories and serialized by Pulumi (`CallbackFunction`). Call `tableName.get()` and create clients inside the returned handler, not in the factory body.
- New frontend origins must be added to `allowedOrigins` in `infra/lib/lambda/rest/Main.ts`.
- Lambdas run on `nodejs18.x` (`infra/lib/Lambda.ts`), not the Node 24 used for development.

## Tests

- Tests mirror source paths: `frontend/src/X` -> `frontend/tests/unit/X`, `infra/lib/X` -> `infra/tests/lib/X`. Frontend unit tests outside `tests/unit/` are not picked up.
- Use `it` with `expect`, and `// Given`, `// When`, `// Then` sections.
- jest-dom matchers are set up globally in the frontend. Pass callback props to test events; the `component.$on` examples in `docs/how-to/unit-tests.md` are out of date.
- Build Lambda events with the helpers in `infra/tests/lib/lambda/Stubs.ts`. Pulumi resource tests use `pulumi.runtime.setMocks`.

## Workflow

- For dependency updates, follow `.agents/skills/update-dependencies/SKILL.md`.
- Update `docs/` when behavior changes, and link new pages from `docs/index.md`.
- PRs follow `.github/pull_request_template.md`.
