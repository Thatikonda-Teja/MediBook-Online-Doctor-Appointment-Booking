# Frontend deployment

Build the static frontend with Node.js 22.22.0 or newer:

```sh
npm ci
npm run type-check
npm test
npm run build
```

Publish the contents of `dist/` to the static host. Configure the host to serve `index.html` for unknown paths so client-side routes such as `/dashboard/patient` resolve to the React application.

Set `VITE_API_URL` in the build environment to the public base URL of the NestJS API before running `npm run build`. Vite embeds `VITE_*` values in client assets at build time; do not put credentials, signing keys, or other secrets in these variables.

For local development, `.env.example` uses port 3000 to match the API's default CORS origin and points the frontend to `http://localhost:3003`. Copy it to `.env` and adjust `VITE_API_URL` when the API is hosted elsewhere.
