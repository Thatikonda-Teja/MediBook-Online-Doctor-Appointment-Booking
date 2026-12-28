# MediBook — Doctor Appointment Booking

MediBook is a responsive doctor appointment and hospital management frontend. Patients can register, sign in, browse departments and doctors, book appointments, and manage appointment documents. Role-based dashboards provide patient, doctor, and admin views.

## Frontend stack

- React 19 and TypeScript
- Vite 8
- Tailwind CSS 4
- React Router 8
- Vitest, jsdom, and React Testing Library

## Requirements

- Node.js 22.22.0 or newer
- npm
- The NestJS API, normally available at `http://localhost:3003`

## Local development

```powershell
npm ci
Copy-Item .env.example .env
npm run dev
```

Vite serves the app at `http://localhost:3000` by default to match the API's local CORS origin. Set `VITE_API_URL` in `.env` when the API uses another address.

## Checks and production preview

```powershell
npm test
npm run type-check
npm run build
npm run preview
```

`npm run build` writes the deployable static site to `dist/`. See [frontend deployment](./docs/frontend-deployment.md) for hosting and environment details.

## API and authentication

The API client uses `VITE_API_URL` and defaults to `http://localhost:3003`. JWTs are attached to API requests from the existing browser session storage behavior. Backend authorization remains authoritative; frontend role checks only control navigation and presentation.