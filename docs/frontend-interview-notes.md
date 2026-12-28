# MediBook Frontend Interview Notes

These notes follow the current React source, including its Axios integration,
route guards, booking form, dashboard views, and logout flow. They describe the
implemented behavior rather than planned features.

## 1. Frontend overview

The frontend is a React single-page application built with Vite and TypeScript.
React Router switches between screens without a full page reload. UI components
call named functions in `src/api.ts`; that file owns the shared Axios client,
base API URL, JWT request header, and response error normalization.

```text
Browser
  -> React Router route
  -> page/component and form state
  -> named function in src/api.ts
  -> Axios request interceptor adds JWT when present
  -> NestJS API
  -> Axios response interceptor returns data or normalized error
  -> component updates state, navigates, or displays a toast
```

### Main user journey

1. Landing page: user can go to registration or login.
2. Registration: form validates the fields in the browser, then calls the
   backend. Registration creates a PATIENT account; the user logs in separately.
3. Login: API returns an access token and user roles. The component stores them
   in localStorage and routes ADMIN to the admin dashboard, DOCTOR to the
   doctor dashboard, and PATIENT to appointment booking.
4. Appointment booking: component loads departments/doctors, validates a
   future date and time, and posts the booking without a patient ID. The API
   determines patient identity from the JWT.
5. Confirmation: shows the API response and provides a Log out button. The
   button revokes the current token through the API, clears localStorage, and
   navigates to Login.

## 2. Current source file-by-file guide

### Application entry and routing

| File | What it does |
|---|---|
| [`src/main.tsx`](../src/main.tsx) | Vite entry point; imports global CSS and renders `<App />` inside `React.StrictMode`. |
| [`src/App.tsx`](../src/App.tsx) | Creates the BrowserRouter and lazy-loaded application routes. It mounts the toast container and wraps patient, admin, and doctor screens in `ProtectedRoute`. |
| [`src/HealthCare/ProtectedRoute.tsx`](../src/HealthCare/ProtectedRoute.tsx) | Checks `authToken` and parses `authUser` from localStorage. Missing login redirects to `/Login`; a missing required role redirects to `/unauthorized`. This is UI navigation control, not a replacement for API guards. |
| [`src/HealthCare/LandingPage.tsx`](../src/HealthCare/LandingPage.tsx) | Displays the landing message and background image. The Login action is in the top-right; Book Appointment navigates to registration. |
| [`src/HealthCare/SuccessMessage.tsx`](../src/HealthCare/SuccessMessage.tsx) | Older registration-success screen with a link to login. The current `RegisterForm` navigates directly to `/Login` after success. |
| [`src/HealthCare/BookingAppointmentMessage.tsx`](../src/HealthCare/BookingAppointmentMessage.tsx) | Patient-only welcome screen with a link to the appointment form. The current login flow sends patients directly to `/Appointment`, so this route is available but not the normal post-login destination. |
| [`src/HealthCare/ConfirmationMessage.tsx`](../src/HealthCare/ConfirmationMessage.tsx) | Reads appointment details from React Router location state, displays the booking response, and always offers Log out. Details may be unavailable after a refresh because navigation state is not persistent; the logout action remains available. |
| [`src/HealthCare/useLogout.ts`](../src/HealthCare/useLogout.ts) | Shared logout behavior used by dashboard and confirmation pages: calls the logout API, displays success/error feedback, always clears local credentials, and navigates to `/Login`. |

### API client and integration

| File | What it does |
|---|---|
| [`src/api.ts`](../src/api.ts) | Creates Axios, configures the API base URL, defines request/response interceptors, centralizes `apiRequest()`, and exports typed backend functions. |
| [`tests/api.test.ts`](../tests/api.test.ts) | Uses Axios's adapter seam to verify endpoint URLs, filters, Bearer header, booking body, logout request, and normalized errors without requiring a running API. |

### Forms and page behavior

| File | What it does |
|---|---|
| [`src/HealthCare/AddInputValues.tsx`](../src/HealthCare/AddInputValues.tsx) | Reusable labeled input component; also exports a reusable select component. |
| [`src/HealthCare/RegisterForm.tsx`](../src/HealthCare/RegisterForm.tsx) | Maintains name/email/password state, performs basic client validation, calls `registerPatient`, shows a toast, and navigates to Login. |
| [`src/HealthCare/LogIn.tsx`](../src/HealthCare/LogIn.tsx) | Maintains credential state, calls `loginUser`, stores token/profile in localStorage, and navigates based on returned role. |
| [`src/HealthCare/Appointment.tsx`](../src/HealthCare/Appointment.tsx) | Loads catalog data, filters doctors by selected department, validates a future date/time, calls `createAppointment`, and passes the returned appointment to the confirmation route. |
| [`src/HealthCare/dashboards/AdminDashboard.tsx`](../src/HealthCare/dashboards/AdminDashboard.tsx) | Hospital overview, operational statistics, appointment search, and recent appointment table. |
| [`src/HealthCare/dashboards/DoctorDashboard.tsx`](../src/HealthCare/dashboards/DoctorDashboard.tsx) | Shows a doctor's own assigned schedule or, for admins, a selected physician's schedule. |
| [`src/HealthCare/dashboards/PatientDashboard.tsx`](../src/HealthCare/dashboards/PatientDashboard.tsx) | Shows a patient's appointments and document actions; admins can select a patient and review their appointments. |
| [`src/HealthCare/dashboard/DashboardShell.tsx`](../src/HealthCare/dashboard/DashboardShell.tsx) | Shared responsive navigation, profile header, branding, and sign-out action. |
| [`src/HealthCare/dashboard/DashboardComponents.tsx`](../src/HealthCare/dashboard/DashboardComponents.tsx) | Reusable statistics, appointment table, status, loading, alert, and memoized patient appointment components. |
| [`tests/dashboard.test.tsx`](../tests/dashboard.test.tsx) | Tests sign-out behavior and confirms the doctor dashboard uses the doctor-scoped appointment API rather than the all-patients/admin endpoints. |
| [`tests/routes.test.tsx`](../tests/routes.test.tsx) | Covers route access, role checks, and authentication redirects. |

### Shared presentation and test utilities

| File | What it does |
|---|---|
| [`src/Toastify.ts`](../src/Toastify.ts) | Wraps `react-toastify` success, error, info, and warning notifications. |
| [`src/index.css`](../src/index.css) | Loads Tailwind 4 and defines centralized theme tokens and global page styles. |
| [`src/App.css`](../src/App.css) | Contains application-level styles; most project page styles come from Tailwind and HealthCare CSS. |
| [`src/HealthCare/Style.css`](../src/HealthCare/Style.css) | Styles registration/login/booking/confirmation pages and shared form controls. |
| [`src/HealthCare/DashboardPages.css`](../src/HealthCare/DashboardPages.css) | Shared dashboard and public landing styles, including responsive navigation, statistics, and tables. |
| [`tests/setup.ts`](../tests/setup.ts) | Imports jest-dom matchers for React Testing Library assertions. |
| [`src/auth/session.ts`](../src/auth/session.ts) | Safely parses the stored authentication profile. |

## 3. `api.ts`: Axios integration, explained step by step

### Base URL and shared instance

```js
const API_BASE_URL = (
  import.meta.env.VITE_API_URL || "http://localhost:3003"
).replace(/\/+$/, "");
```

1. Read the API origin from the frontend environment variable.
2. Use `http://localhost:3003` for local development if it is not set.
3. Remove trailing slashes so joining the base URL and endpoint does not produce
   duplicate slashes.

```js
export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: { Accept: "application/json" },
});
```

This instance is shared by all requests. Its `baseURL` and default JSON response
preference are configured once instead of repeated in every component.

### Request interceptor: attach JWT

```js
apiClient.interceptors.request.use((config) => {
  const token = localStorage.getItem("authToken");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});
```

Before Axios sends each request:

1. Read the current token from localStorage.
2. If present, set the standard `Authorization: Bearer <token>` header.
3. Return the updated config so Axios can send it.

The interceptor attaches a token whenever one exists, even for public API calls.
The backend decides which routes actually require authentication.

### Response interceptor: consistent errors

```js
apiClient.interceptors.response.use(
  (response) => response,
  (error) => { /* normalize the message, then reject */ },
);
```

- Successful Axios responses pass through unchanged.
- For Nest validation errors, `data.message` may be an array; the interceptor
  joins its entries into one message.
- For other server errors, it uses the backend message or an HTTP-status
  fallback.
- For network failures, it names the configured API URL so a wrong port or
  stopped server is easier to diagnose.
- It rejects with an `Error`; components can display `error.message`.

### `apiRequest()` and endpoint helpers

`apiRequest(path, { method, body, params })` builds one Axios request. It maps
`body` to Axios `data`, sends query parameters through `params`, and returns
`response.data` so components do not have to unwrap Axios responses.

The exported helpers express application intent:

| Helper | HTTP request |
|---|---|
| `getDepartments()` | `GET /departments` |
| `getDoctors(departmentId?)` | `GET /doctors`, optionally with `departmentId` query |
| `registerPatient(user)` | `POST /auth/register` |
| `loginUser(credentials)` | `POST /auth/login` |
| `logoutUser()` | `POST /auth/logout`, with the interceptor's current token |
| `createAppointment(appointment)` | `POST /appointments` |
| `getMyAppointments()` | `GET /appointments/my` (exported; no current screen calls it) |
| `getMyDoctorAppointments()` | `GET /doctors/me/appointments` for the authenticated DOCTOR account |
| `getDashboardStats()` | `GET /admin/dashboard/stats` |
| `getPatients()` | `GET /admin/patients` (ADMIN only) |
| `getAdminAppointments(filters)` | `GET /admin/appointments` with non-empty filters |

### Why interceptors are useful here

Without an interceptor, every protected component would separately read
localStorage and construct the Bearer header. Without the response interceptor,
every component would parse NestJS message formats and network failures.
Centralizing these cross-cutting details makes components smaller and keeps
error behavior consistent.

## 4. Important component flows

### Registration

`RegisterForm` keeps input values in React state. On submit it prevents the
browser's default form submission, checks email and password, disables the
button while sending, and calls `registerPatient()` with
`username`, normalized `useremail`, and `userpassword`. The API assigns the
PATIENT role; the frontend does not choose a role. Success shows a toast and
navigates to Login. Failure displays the normalized API error.

Browser-side checks improve usability, but backend DTO validation remains the
security/consistency boundary.

### Login

`LogIn` calls `loginUser()` with normalized email and password. On success it
stores `access_token` under `authToken` and the safe user response under
`authUser`. ADMIN goes to `/dashboard/admin`; DOCTOR goes to
`/dashboard/doctor`; PATIENT goes to `/Appointment`; other roles go to
`/unauthorized`.

The browser uses roles for navigation only. NestJS guards enforce API
authorization independently.

### Doctor appointments

The doctor dashboard does not request the general patient list or the admin
appointment-filter endpoint. It calls `getMyDoctorAppointments()`, which sends
`GET /doctors/me/appointments` with the stored Bearer token. The API identifies
the current account from the JWT, finds the doctor profile linked to that user,
and returns appointments for that profile. The table shows patient details
from those appointment records.

The appointment's `patient_id` is a user ID, while `doctor_id` is a doctor
profile ID. The profile-to-login association is stored as `doctors.user_id`.
An administrator must link an existing DOCTOR account to the correct profile
before the endpoint can return assignments.

### Booking

`Appointment` loads departments and doctors in a `Promise.all` effect and
tracks loading, submission, and error state. Selecting a department calls
`getDoctors(selectedDepartmentId)`. It sets the browser date/time minimum and
performs a final future-time check before submitting.

`createAppointment()` receives doctor ID, date, time, and optional reason. It
does not receive patient ID: the backend extracts that identity from the
verified JWT. On success, the returned appointment is passed as route state to
`/ConfirmationMessage`.

### Logout

Both `DashboardPages` and `ConfirmationMessage` use the same `useLogout` hook:

1. `logoutUser()` makes `POST /auth/logout` while the token is still in
   localStorage, allowing the interceptor to attach it.
2. The API stores that JWT's `jti` as revoked until its expiration.
3. On success, show a success toast.
4. On failure, show a warning that local sign-out will happen but server
   revocation may not have completed.
5. In either case, clear `authToken` and `authUser`, then replace the route with
   `/Login`.

## 5. Routes and access control

| Frontend path | Component | Frontend requirement |
|---|---|---|
| `/` | LandingPage | Public |
| `/registerform` | RegisterForm | Public |
| `/Login` | LogIn | Public |
| `/successMessage` | SuccessMessage | Public, but current registration navigates straight to Login |
| `/BookingAppointmentMessage` | BookingAppointmentMessage | PATIENT |
| `/Appointment` | Appointment | PATIENT |
| `/ConfirmationMessage` | ConfirmationMessage | PATIENT |
| `/dashboard/admin` | AdminDashboard | ADMIN |
| `/dashboard/doctor` | DoctorDashboard | ADMIN (existing filter view) or DOCTOR (own linked profile) |
| `/dashboard/patient` | PatientDashboard | ADMIN |
| `/unauthorized` | Access-denied component | Public |

The doctor dashboard is dual-purpose: admins retain the existing doctor
appointment filter, while DOCTOR accounts see only appointments assigned to
their linked profile. The Patient dashboard remains an admin-only filter view.
The server's JWT and role guards are authoritative; localStorage checks alone
are not security.

## 6. jti and JWT logout

`jti` means **JWT ID**. It is a unique identifier for one token, generated as a
UUID when the backend signs in the user. It is not the user's ID, password, or
the JWT itself.

The logout request includes the full JWT as a Bearer token. The backend verifies
it, reads `jti` (which identifies that exact token) and `exp` (its expiry),
then stores the ID in `revoked_tokens`. Future requests with that token fail
JWT validation. Logging out one token does not revoke a separate token from a
different login/device. Tokens created before the `jti` change must be replaced
by logging in again.

After booking, the confirmation page provides a Log out button. This logs out
the patient from this browser and returns to Login; it does not cancel or delete
the appointment.

## 7. Ports, environment, and CORS

- React dev server defaults to `http://localhost:3000`.
- NestJS API is configured locally on port `3003`.
- `VITE_API_URL` controls the frontend's API origin; it does not set the
  React server's port.
- Backend `FRONTEND_URL` must match the browser's exact origin for CORS,
  including hostname and port.

Example frontend `.env`:

```dotenv
PORT=3000
VITE_API_URL=http://localhost:3003
```

Restart React after changing environment variables. Never put database
passwords or JWT secrets in frontend environment variables; frontend variables
are bundled into browser code.

## 8. Testing and known limitations

- `tests/api.test.ts` uses a fake Axios adapter, so request-helper tests do not need a
  live NestJS server or PostgreSQL.
- `tests/dashboard.test.tsx` covers the dashboard's logout button behavior.
- The Vitest suite also covers the route/auth flow, booking, API contracts, and
  `VITE_API_URL`; it runs without a live NestJS server or PostgreSQL.
- `getMyAppointments()` exists, but no current frontend page calls it.
- Confirmation details are passed through in-memory router state; refreshing
  that page loses the details, although the logout control remains available.
- Login roles and profile are held in localStorage; this has XSS exposure and
  is a production-hardening consideration.
- Admin's Doctor/Patient screens remain admin-only filters. The DOCTOR
  dashboard uses its own profile-scoped appointments endpoint.

## 9. Interview-ready explanation

### English

> The frontend is a React single-page application using React Router for
> navigation. I centralized backend calls in `src/api.ts` using Axios. The
> request interceptor attaches the JWT from localStorage, while the response
> interceptor normalizes server validation errors and network errors. Forms
> call named API helpers, update React state, and navigate or show toast
> feedback. The booking request omits patient ID because the backend derives
> it from the JWT. After a successful booking, the confirmation page lets the
> patient call the logout API; the same logout hook is also used by the
> administrator dashboard.

### Telugu

> “Frontend React single-page application. React Router pages navigate చేస్తుంది.
> `src/api.ts`లో shared Axios client ఉంది. Request interceptor localStorage
> నుంచి JWT తీసుకుని Bearer header పెడుతుంది; response interceptor backend
> validation/network errorsని readable messageగా మార్చుతుంది. Booking requestలో
> patient ID పంపము; backend verified JWT నుంచి patientని గుర్తిస్తుంది.
> Booking తర్వాత confirmation pageలో Logout button APIని call చేసి token revoke
> చేసి browser credentials clear చేస్తుంది.”
