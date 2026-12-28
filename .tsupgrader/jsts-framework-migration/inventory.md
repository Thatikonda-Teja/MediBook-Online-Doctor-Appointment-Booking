# CRA to Vite Migration Inventory

## Scope and source setup

- Repository and package: this repository root; one frontend package (not a monorepo).
- Source: Create React App 5.0.1, React 19.1.1, JavaScript, Tailwind CSS 3.4.14, React Router DOM 6.30.1.
- Target: Vite 8, React 19.3.x, TypeScript 7, Tailwind CSS 4, React Router 8.
- Source baseline: 20 JavaScript/JSX modules, 4 CSS files, one SVG, one JPG. The source baseline had no Vite config, TypeScript config, or direct TypeScript dependency. At that baseline, `react-scripts` supplied TypeScript 4.9.5 transitively.
- Package files: `package-lock.json` lockfileVersion 2; root dependency declarations match `package.json`. Installed Node/npm: v22.18.0 / 11.16.0. No `engines` field or CI/runtime pin was found in the frontend package.
- CRA scripts: `start`, `build`, `test`, `eject`. The production output is `build/`.
- CRA HTML uses `%PUBLIC_URL%` paths and default Create React App metadata.
- Tailwind 3 is wired through CRA's config detection when `tailwind.config.js` exists. CRA's webpack configuration calls `require.resolve('tailwindcss')`; changing that dependency to Tailwind 4 while CRA remains active would break the source build. Keep the source Tailwind 3 path usable during coexistence.
- `src/index.css` owns global styles and the current design tokens; `src/HealthCare/DashboardPages.css` and `Style.css` are shared screen styles.

## Existing application behavior to preserve

- Eleven declared client routes in `src/App.js`: landing, registration, registration success, login, patient booking welcome, appointment booking, appointment confirmation, three role dashboards, and unauthorized access.
- Role-gated routes use `ProtectedRoute`; auth state is held in `localStorage` as `authToken` and `authUser`, and logout calls the backend.
- Existing UI components and CSS already implement the Aurevia visual refresh. Preserve the current pages, copy, layout behavior, image assets, and CSS rather than recreating them during the build-tool migration.
- `src/api.js` is the centralized Axios client. Existing operations cover departments, doctors, patient registration/login/logout, appointment creation/listing, appointment documents upload/download, admin statistics/patient/appointment reads, and the doctor's appointments.
- API base URL currently reads `REACT_APP_API_URL` with a localhost fallback. Preserve deployed configurations while introducing Vite's `VITE_API_URL`.
- Do not fabricate UI data or add routes that imply unavailable backend functionality. Existing `api.js` does not expose operations for every feature listed in the desired future route map.

## Baseline evidence

- Source build: `npm run build` — PASS (CRA production bundle compiled).
- Source tests: `CI=true npm test -- --runInBand` — PASS, 3 suites / 8 tests; no failures or skips. Existing React Router future-flag console warnings were emitted.
- Source startup: CRA root page returned HTTP 200 through the runtime-validation HTTP probe on port 4317.
- Persisted validation plan/result: `../runtime-validation/eval-plan.json` and `../runtime-validation/standalone-result.json`.
- Dirty-worktree checkpoint: pre-migration HEAD `ce106432c15d9a58b8d34f26c081d1af804e5632`; Git-generated diff saved outside the repository at `C:\Users\hp\.copilot\session-state\60bb5833-7bd6-467a-abda-2204af20fed7\files\source-worktree-before-migration.patch`. The patch reverse-check passed. No untracked source files existed at checkpoint time.
- Registry compatibility check: React/React DOM 19.3.1; Vite 8.4.6; `@vitejs/plugin-react` 6.4.0 (Vite 8 peer); TypeScript 7.1.2; Tailwind CSS and `@tailwindcss/vite` 4.3.5 (Vite 8 peer); `react-router` 8.5.5; `@types/react` 19.3.4; `@types/react-dom` 19.3.0; Vitest 5.1.2; jsdom 26.1.0. React Router 8 is the `react-router` package; `react-router-dom@8` is not published. The initial additive phase used the SWC plugin to avoid the legacy CRA/Babel peer graph; after CRA removal, the standard React plugin was adopted because its latest stable version supports Vite 8 and avoids an unused-SWC recommendation. No force/legacy-peer install was used.
- Runtime constraint: React Router 8 requires Node >=22.22.0. Node 22.22.0 was installed alongside the existing Node 22.18.0 and used explicitly for target commands and runtime validation. jsdom 26.1.0 was selected because the current latest jsdom release requires a later Node patch.

## Target implementation status

- Vite 8 with the standard React plugin and Tailwind 4 is the only build and development system. Strict TypeScript 7 configuration, Vite entry, and Vite scripts are in place.
- All 20 original JavaScript/JSX application modules were converted to TypeScript/TSX. CRA-only entry/config/test files were removed; the final repository contains no `.js` or `.jsx` application modules.
- React Router routes are lazy-loaded with existing authentication and role checks retained; tests cover route access, login, registration, booking, logout, API contracts, and environment configuration.
- Final clean-install standalone validation passed all eight assertions with plan hash `c1decde03b241f9c93021e9a77624e8149d5ee8a798d110328692a31e22e6f9b`: type-check, 27/27 tests (four files, zero failures/skips), production build, dev/start and preview root/protected-route probes. Result: `../runtime-validation/standalone-result.json`.
- Development-server contract smoke test: Vite emitted an HMR WebSocket update after a module edit; an invalid TypeScript module returned HTTP 500 and recovered to HTTP 200 after correction; the temporary server and files were cleaned up.
- Browser-based visual inspection was not performed because the local Playwright Chromium executable is not installed. The user did not authorize browser installation; HTTP route probes and automated component tests are the available evidence.

## Contract changes

| Contract | Source value | Target value | Why required | Alternatives considered | Validation evidence | Approval status |
| --- | --- | --- | --- | --- | --- | --- |
| Node runtime floor | No declared package floor; baseline host Node 22.18.0 | Node >=22.22.0 | React Router 8 requires Node >=22.22.0 | Keep Router 7 (not the requested target) | Target runtime selected as Node 22.22.0 | Approved change |
| Dev/start command | `npm start` ran the source dev server | `npm run dev` and `npm start` run Vite | User requires Vite only | Keep the source runner as fallback (prohibited) | Final runtime result probes both commands; manual HMR, error recovery, and cleanup checks passed | Approved change |
| Build output | `build/` | `dist/` | User explicitly requires Vite's standard output directory | Configure custom `build/` output | Final clean-install build emitted `dist/`; old `build/` is absent | Approved change |
| Test command | Jest via `react-scripts test` | `npm test` via Vitest | Remove source test/build runner | Retain CRA/Jest (prohibited) | Final clean-install replay: 27/27 passed; zero failures/skips | Approved change |
| API environment key | `REACT_APP_API_URL` | `VITE_API_URL` | Vite's client environment convention | Retain old-prefix fallback after full cutover | API/environment tests passed; local `GET /departments` returned HTTP 200 with an array response | Approved change |
| CSS build integration | Tailwind CSS 3 source config | Tailwind CSS 4 Vite plugin | User explicitly requires Tailwind 4 | Keep parallel Tailwind 3 config | Target production build | Approved change |

## Dependency security status

The original audit reported 70 findings (4 critical, 41 high, 14 moderate, 11 low) while the legacy test/build dependency tree was installed. After the Vite-only lockfile regeneration and semver-safe `npm audit fix`, the production-only audit reports zero vulnerabilities. The full audit reports two high-severity development-only findings in the jsdom/parse5 dependency chain (GHSA-wp8c-jm64-5g84). npm offers a fix only through `jsdom@29.1.1`, a major upgrade; it was not applied without approval. No `--force` audit fix was run.

## Source configuration and integration map

| Area | Source evidence | Migration consideration |
| --- | --- | --- |
| App entry | `src/index.js`, `src/App.js`, `public/index.html` | Vite uses root `index.html` and `src/main.tsx`; source files are removed. |
| Routing/auth | `src/App.js`, `src/HealthCare/ProtectedRoute.js`, `src/HealthCare/useLogout.js` | Preserve existing paths and authorization decisions; use React Router 8's `react-router` package. |
| API/auth | `src/api.js`, auth and booking components | Preserve Axios contracts, JWT headers, error messages, upload/download flows, and auth state; use `VITE_API_URL`. |
| Styling/assets | `src/index.css`, `src/HealthCare/*.css`, `src/assets/landing.jpg`, `public/*` | Preserve custom CSS and brand assets; use Tailwind 4 through Vite. |
| Tests | `src/App.test.js`, `src/api.test.js`, `src/HealthCare/DashboardPages.test.js`, `src/setupTests.js` | Port behavior coverage to Vitest without reducing critical assertions. |
| Deployment output | Source `build/` output; no deployment config found in the frontend root scan | Vite writes standard `dist/`; deployment documentation describes SPA fallback. |
