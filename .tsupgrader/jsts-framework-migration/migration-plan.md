# React Framework Migration Plan

Target path: the existing frontend package at the repository root. This is a full in-place framework replacement, not a second application. The user explicitly authorized the Vite-only cutover.

## Dependency-ordered work

| ID | Work item | Source evidence | Target design | Dependencies | Validation | Status |
| --- | --- | --- | --- | --- | --- | --- |
| M0 | Capturing source baseline and checkpoint | Original CRA scripts, three test suites, dirty tracked worktree | Preserve the pre-migration worktree patch and source runtime evidence | None | Reverse-check, source build, 8 tests, dev-server probe | Complete |
| M1 | Adding target foundation | No Vite or TypeScript config; CRA entry and HTML | Vite 8, `@vitejs/plugin-react`, Tailwind 4, strict TypeScript 7, Vite entry and independent target commands | M0; Node 22.22.0 | Target type-check, build, and dev probe; source build/tests passed before cutover | Complete |
| M2 | Migrating route shell and authentication | Eleven source routes, localStorage JWT/profile, role guard | Convert routes to React Router 8, preserve paths/role decisions, lazy-load pages, add 404 | M1 | Route/auth tests, type-check, target route probes | Complete |
| M3 | Converting application/API modules | 20 original JavaScript/JSX modules and backend DTOs | Convert all application modules to TypeScript; keep Axios endpoints and request shapes; model observed DTOs | M1-M2 | Type-check, API/booking/auth tests, source tree extension scan | Complete |
| M4 | Moving styling to Tailwind 4 | Tailwind 3 directives/config and existing custom CSS | Use Tailwind 4 Vite integration and centralized tokens; preserve existing UI styles/assets | M1 | Production build and CSS compilation | Complete |
| M5 | Porting tests and cross-cutting behavior | Jest tests cover API requests, dashboard logout, and starter smoke test | Vitest/jsdom tests cover API contracts, VITE_API_URL, routes, roles, auth, booking, and dashboard behavior | M1-M4 | Four test files; 27 passing tests before final clean-install replay | Complete |
| M6 | Reviewing cutover contracts | Source scripts, `build/` output, source env key | Apply the expressly requested Vite commands, `dist/`, VITE_API_URL, and Vite-compatible tests | M1-M5 | User's full-cutover authorization in the migration request | Complete |
| M7 | Cutting over and removing source framework | Legacy configs and packages remain until parity | Make Vite the sole build/dev/test system; regenerate lockfile; remove unused source config and old build output | M6 | Clean `npm ci`, type-check, tests, production build, dev/preview probes, dependency and reference scans | Complete |

## Contract changes

| Contract | Source value | Target value | Why the source value cannot be preserved | Alternatives considered | Validation evidence | Approval status |
| --- | --- | --- | --- | --- | --- | --- |
| Node runtime floor | No package `engines`; observed source host Node 22.18.0 | Node >=22.22.0 | Requested React Router 8 requires Node >=22.22.0 | React Router 7 would not satisfy the requested target; lower Node would violate package engine requirements | Runtime validation selects Node 22.22.0 | Approved change |
| Development/start commands | `npm start` started the source dev server on port 3000 | `npm run dev` and `npm start` run Vite; `npm run preview` serves production output | The user requires Vite as the only build system | Keeping the source server as a fallback is explicitly prohibited | Final standalone plan probes `dev`, `start`, and `preview`; each root and protected-route request returned HTTP 200 | Approved change |
| Development-server behavior | Source server provided watch rebuild/HMR, browser opening, port selection | Vite HMR; Vite does not automatically open a browser; `PORT` is honored and configured ports bind strictly | Source server is removed and Vite owns development | Retain a second server (prohibited); change CORS origin (not required) | HMR WebSocket update received after file edit; invalid TS module returned HTTP 500 and recovered to 200; server port released after cleanup | Approved change |
| Production output | Source build wrote `build/` | Vite writes standard `dist/` | User explicitly requires Vite's standard `dist` output | Configure Vite to keep `build/` (not selected) | Clean-install production build emitted `dist/`; old `build/` output is absent | Approved change |
| Test command and runner | `npm test` ran Jest through react-scripts | `npm test` runs Vitest once | Source runner is part of the removed build system | Retain CRA/Jest (prohibited); use Vitest without CRA | Final clean-install replay: 27/27 tests passed, 0 failed/skipped | Approved change |
| Frontend API base URL | `REACT_APP_API_URL` with localhost fallback | `VITE_API_URL` with the same localhost fallback | Vite only exposes variables using its `VITE_` prefix | Keep source-prefixed fallback (not needed after complete cutover) | API/environment tests passed; local `GET /departments` returned HTTP 200 with an array response | Approved change |
| Styling integration | Tailwind CSS 3 through source config | Tailwind CSS 4 through Vite plugin | User explicitly requires Tailwind 4 | Keep old config/dependency as fallback (prohibited) | Vite production build and type-check | Approved change |
| Routing package | React Router DOM 6.30.1 | `react-router` 8.5.5 | Target major version publishes its application API from `react-router` | Use Router 7 to preserve old import package (does not meet target) | Route/auth tests and production build | Approved change |

## Current gate

The source baseline is recorded in `inventory.md` and the original runtime result. The user authorized final cutover. `npm ci` succeeded on Node 22.22.0; standalone runtime validation passed all eight assertions (27/27 tests, no skips) with plan hash `c1decde03b241f9c93021e9a77624e8149d5ee8a798d110328692a31e22e6f9b`. Vite HMR, error surfacing/recovery, and cleanup were manually verified. The Vite production build emits `dist/`; the source output and dependency graph are removed. `npm audit fix` applied the compatible Terser remediation. The production dependency audit is clear; two high-severity development-only findings remain through jsdom/parse5 and require a major jsdom upgrade. No material contract remains unapproved.
