# MediBook Full-Stack Interview Notes

These notes describe the implementation found in the React frontend and the
NestJS API source. They distinguish working features from requested or possible
future features. Do not describe a feature as implemented unless it is listed
as implemented in these notes.

## 1. Project introduction

### 30-second introduction

> MediBook is an online doctor appointment-booking application. The frontend is
> built with React, and the backend is a NestJS REST API backed by PostgreSQL
> through TypeORM. A patient can register, log in, browse the seeded department
> and doctor directory, and book an appointment. The API stores appointments
> against the authenticated patient and selected doctor. JWT authentication
> and role guards protect the relevant API routes.

### One-minute explanation

> The React application calls a NestJS API through a shared Axios client. Users
> register as patients; the backend hashes their password with bcrypt and
> assigns the seeded PATIENT role. At login, the API verifies the password and
> returns a short-lived JWT containing the user's ID and roles. The Axios
> request interceptor attaches that token to later requests.
>
> The database has users, roles, departments, doctors, and appointments, plus
> the user-role junction table. TypeORM entities describe the tables, while
> versioned migrations create the schema and seed the roles and doctor
> directory. An appointment's `patient_id` references a user and its
> `doctor_id` references a doctor profile. A unique `doctors.user_id` link
> associates a doctor login with that profile, allowing the API to find only
> the profile's appointments.

### Detailed purpose and actual users

MediBook gives a patient a simple way to select an available directory doctor,
choose an appointment date and time, and persist the booking. It demonstrates
frontend forms, HTTP APIs, validation, authentication, authorization, relational
data, and migrations in one project.

| Account / role | What the current code supports |
|---|---|
| PATIENT | Register and log in; browse departments/doctors; submit an appointment; the API has a `GET /appointments/my` endpoint for the authenticated patient. |
| ADMIN | View dashboard counts, patient records, and appointment records; filter appointments by doctor or patient; open the three dashboard views. |
| DOCTOR | Log in to a doctor dashboard and view appointments assigned to the linked doctor profile. An administrator links the DOCTOR account to a doctor profile once. |

ADMIN retains the statistics dashboard and the filtered Doctor and Patient
views. A DOCTOR account uses the Doctor dashboard to see only appointments
assigned to its linked profile. The Patient dashboard remains ADMIN-only.

### Do not overstate these features

- There is no separate `patient` table or Patient module. A patient is a row in
  `user` assigned the `PATIENT` role.
- Seeded doctors begin as directory records. An ADMIN must link each doctor
  account to the correct profile through `PATCH /admin/doctors/:doctorId/account`.
- `GET /doctors/me/appointments` uses the authenticated doctor account to return
  appointments for its linked profile only.
- Appointment statuses include several values, but there is no status-update
  endpoint or UI.
- There are no payments, prescriptions, medical-record management, video
  consultations, notifications, or real-time scheduling in the code inspected.
- The patient appointment-list API exists, and the frontend exports a helper
  for it, but no current screen calls that helper.

## 2. Architecture and request flow

```text
React components and forms
        |
        | Axios apiClient, JSON, optional Bearer JWT
        v
NestJS bootstrap: CORS, ValidationPipe, Swagger
        |
        v
Controller -> Guards -> DTO validation -> Service
        |
        v
TypeORM Repository / QueryBuilder
        |
        v
PostgreSQL tables and constraints

Response: PostgreSQL -> Repository -> Service -> Controller
           -> JSON/HTTP -> Axios response interceptor -> React state/UI
```

### Frontend structure

- `src/main.tsx` mounts the React application using `createRoot` and
  `React.StrictMode`.
- `src/App.tsx` defines lazy-loaded routes with React Router.
- `src/HealthCare/` contains the landing, registration, login, booking,
  confirmation, route-protection, and dashboard components.
- `src/api.ts` is the typed Axios client and the collection of named API
  functions.
- `src/Toastify.ts` wraps success, error, and informational toast messages.

Vite is the only frontend build and development system. The TypeScript
application entry is `src/main.tsx`; production assets are emitted to `dist/`.

For a frontend-focused, file-by-file walkthrough—including the Axios
interceptors and component request flows—see
[frontend-interview-notes.md](./frontend-interview-notes.md).

### Backend structure

The API source is in the sibling `pb-sol-api` repository:

- `src/main.ts` bootstraps NestJS, installs global validation, enables CORS,
  configures Swagger, listens on the configured port, and logs the URLs.
- `src/app.module.ts` imports the feature modules and configures PostgreSQL.
- Each feature module groups a controller, service, and TypeORM entity/repository
  registration. The DoctorModule also uses AppointmentService for the
  doctor-scoped appointments endpoint.
- `src/migrations/` contains the current schema and seed migrations.

### Complete request and response example

For booking, the frontend calls `createAppointment()` in `src/api.ts` with
`doctorId`, `appointmentDate`, `appointmentTime`, and optional `reason`.
The Axios request interceptor adds `Authorization: Bearer <token>` if a token is
stored. NestJS routes `POST /appointments` to `AppointmentController`. The JWT
guard authenticates the caller; the roles guard requires PATIENT; the global
pipe validates `CreateAppointmentDto`. The controller passes the authenticated
user ID and DTO to `AppointmentService`. That service checks the active doctor
and department, validates that the date/time is in the future, saves the
appointment through TypeORM, and reloads it with patient, doctor, and department
data. The response JSON is displayed by the confirmation page.

## 3. Ports, configuration, and running the application

### Current local port arrangement

| Process | Port | Configuration |
|---|---:|---|
| React development server | 3000 in `.env.example`; otherwise Vite's default 5173 | `npm run dev`; may use `PORT` from the frontend environment. |
| NestJS API | 3003 in the current local setup | API `.env` has `PORT=3003`; `main.ts` falls back to 3000 if PORT is absent. |
| PostgreSQL | 5432 by default | `DB_PORT` in the API `.env`. |

The frontend's `VITE_API_URL` sets the API destination; it does **not** set
the React dev-server port. The Axios client defaults to
`http://localhost:3003`. Create or update the frontend `.env` if you want to be
explicit:

```dotenv
PORT=3000
VITE_API_URL=http://localhost:3003
```

The backend `.env` should contain local values for `DB_HOST`, `DB_PORT`,
`DB_USER`, `DB_PASSWORD`, `DB_NAME`, and `JWT_SECRET`. Set
`FRONTEND_URL=http://localhost:3000` when the React app is on port 3000. Keep
actual passwords and JWT secrets private and never commit `.env`.

### Demo startup sequence

1. Start PostgreSQL and confirm that the configured database exists.
2. In a PowerShell window, move to the API repository:

   ```powershell
   cd D:\Teja_Projects\pb-sol-api
   npm run migration:run
   npm run start:dev
   ```

   The current API port is 3003. The terminal prints the API URL and Swagger
   URL after NestJS starts. Swagger is at
   `http://localhost:3003/api`.
3. In a second PowerShell window, start React:

   ```powershell
   cd D:\Teja_Projects\medibook-doctor-appointment-booking
   npm start
   ```

4. Open `http://localhost:3000`. If React chooses a different port because 3000
   is occupied, set backend `FRONTEND_URL` to that exact origin and restart the
   API.
5. Test the public directory endpoint in PowerShell:

   ```powershell
   Invoke-RestMethod http://localhost:3003/departments
   ```

### Commands and what they do

| Command | Repository | Meaning |
|---|---|---|
| `npm install` | Either | Install dependencies for a fresh checkout. |
| `npm run migration:run` | API | Apply pending TypeORM migrations using `src/data-source.ts`. |
| `npm run migration:revert` | API | Revert the latest migration. Review its `down` method first; it may drop data/tables. |
| `npm run migration:create -- src/migrations/Name` | API | Create an empty migration file. |
| `npm run migration:generate -- Name` | API | Generate a migration based on TypeORM metadata/database differences; review generated SQL before applying. |
| `npm run start:dev` | API | Start NestJS in watch mode. |
| `npm run build` | API or frontend | Compile the NestJS API or create the Vite production build in `dist/`. |
| `npm test -- --runInBand <test-file>` | API | Run selected Jest tests once. |
| `npm test -- <test-file>` | Frontend | Run a selected Vitest test once. |
| `npm run dev` | Frontend | Start the Vite development server. |
| `npm run preview` | Frontend | Preview the production build locally. |

## 4. NestJS fundamentals used here

| Concept | Meaning and MediBook example |
|---|---|
| Module | A feature boundary that declares controllers, providers, and imports. `AppointmentModule` registers `Appointment`, `Doctor`, and `User` repositories and exports `AppointmentService` for AdminModule. |
| Controller | The HTTP boundary. `AppointmentController` receives the request, applies route decorators/guards, and calls the service. It does not contain the booking query logic. |
| Service | A provider for business logic. `AppointmentService.create()` checks doctor availability, validates future time, persists the appointment, and translates a duplicate-slot database error. |
| Provider | A class Nest can construct and inject. Services and guards are providers. |
| Dependency injection | Nest supplies providers in constructors. For example, `AppointmentService` receives repositories through `@InjectRepository`. |
| Decorator | Metadata attached to a class or method. `@Controller('appointments')`, `@Post()`, `@Roles(PATIENT)`, and `@ApiCreatedResponse(...)` configure routing, authorization, and documentation. |
| Guard | Runs before the route handler and returns whether access is permitted. `JwtAuthGuard` authenticates; `RolesGuard` checks role metadata. |
| Pipe | Transforms or validates route arguments. The global `ValidationPipe` applies DTO validation, strips non-whitelisted fields, rejects extra fields, and transforms input. |
| Middleware | Runs before route handling, often for logging, cookies, or request processing. No project-specific custom middleware is registered in the inspected source. Nest's CORS integration is configured in bootstrap. |
| Interceptor | Can wrap a request/response inside Nest. No NestJS interceptor is registered. The frontend has Axios request/response interceptors in `src/api.ts`; do not confuse these with Nest interceptors. |
| Repository | TypeORM's data-access object. Services call `find`, `save`, `count`, or `createQueryBuilder` through injected repositories. |

### Why NestJS here, compared fairly with Express

Express is a small, flexible HTTP framework. NestJS runs on an HTTP adapter
(the project installs `@nestjs/platform-express`) and adds a consistent module,
controller, provider, DI, decorator, guard, and pipe structure. That structure
helps keep MediBook's auth, catalog, appointment, and admin areas separated.
Express can implement the same application, but the team would choose and wire
more of those conventions itself. NestJS is not automatically better for every
small service; it is useful here because the application has several related
features and role-protected routes.

| Area | NestJS in this project | Express in general |
|---|---|---|
| Organization | Modules/controllers/providers | Flexible routers and middleware; structure is chosen by the team. |
| DI | Built into Nest | Usually added through a library or manual construction. |
| TypeScript | First-class patterns and decorators | Works with TypeScript, but setup/conventions are more manual. |
| Routing | Decorators such as `@Get()` and `@Post()` | Calls such as `app.get()` / `router.post()`. |
| Authorization | Guards can be attached at class/method scope | Commonly middleware functions. |
| Validation | Pipes plus DTO metadata | Usually a validation library wired into middleware. |
| Learning curve | More concepts and framework conventions | Smaller initial surface; organization is less prescribed. |

## 5. Backend modules and important files

### App / bootstrap

`src/main.ts` creates the Nest app, installs `ValidationPipe`, enables CORS for
`FRONTEND_URL` (fallback `http://localhost:3000`), builds the Swagger document,
mounts it at `/api`, listens on `PORT`, and logs both URLs.

`src/app.module.ts` loads global configuration and calls
`TypeOrmModule.forRoot`. It uses PostgreSQL, the `pg` driver, entity discovery,
SQL logging, and `synchronize: false`. All feature modules are imported here.
The default runtime values in source are localhost, port 5432, postgres, empty
password, and database `pb-sol-api`; use your local `.env`, not these defaults,
for an actual setup.

### Auth module

Files: `auth.module.ts`, `auth.controller.ts`, `auth.service.ts`, `jwt.guard.ts`,
`jwt.strategy.ts`, and `auth/dto/`.

- `AuthModule` imports UserModule, RoleModule, PassportModule, ConfigModule, and
  an asynchronously configured JwtModule.
- The JWT secret is read from `JWT_SECRET`; application initialization throws
  if it is missing. Tokens expire after 15 minutes.
- `POST /auth/register` validates a DTO and returns safe account details. It
  does not return a JWT.
- `POST /auth/login` validates credentials and returns `access_token` plus a
  safe `user` object.
- `POST /auth/logout` requires a valid JWT and revokes that specific access
  token until its expiry.
- `GET /auth/profile` requires a valid JWT and returns the validated JWT
  identity.

**Registration service flow:**

1. Trim username and lowercase/trim email.
2. Check for an existing email; throw `409 Conflict` if found.
3. Look up the `PATIENT` role record; throw a server error if role seeding has
   not happened.
4. Call UserService to bcrypt-hash and save the user with the PATIENT relation.
5. Return ID, username, email, and role name; never return the password hash.

**Login service flow:**

1. Normalize email and load the user with roles.
2. Return `401 Unauthorized` for unknown email or non-matching password.
3. Call `bcrypt.compare` against the stored hash.
4. Build payload fields `sub`, `email`, `username`, `roles`, and a unique `jti`
   token ID.
5. Sign with JwtService and return token/user data.

`JwtAuthGuard` is `AuthGuard('jwt')`. Passport's strategy extracts a Bearer
token and verifies its signature with `JWT_SECRET`. `validate()` maps `sub` to
`request.user.userId`, checks the token ID against the revoked-token table, and
passes through email, username, roles, token ID, and expiry. A successful
logout stores the current token's `jti` and expiry in `revoked_tokens`, so that
token is rejected on later requests. This requires the new revocation migration
to have run. Tokens issued before the `jti` claim was added must be replaced by
logging in again.

The API still does not query the user's current role assignments on each
JWT-authenticated request; a role change may therefore take effect for an
existing, non-revoked token only after it expires or the user signs in again.

### User module

`UserModule` registers `User` with TypeORM and provides UserService plus the
guards used by its controller. UserService is exported for AuthModule.

- `UserService.createUser(dto)` hashes `userpassword` with bcryptjs cost 10,
  creates the entity, saves it, and translates a PostgreSQL duplicate-key
  error (`23505`) into `409 Conflict`.
- `findByEmail(email)` loads `roles`, which login needs to build role claims.
- `findUser()` returns all user rows; `UserController` strips
  `userpassword` from list/create responses.
- `POST /user` and `GET /user` require ADMIN. Public registration uses
  `/auth/register`, not `POST /user`.

### Role module

`Role` stores a unique name. `RoleService.findByName()` supports registration;
`findAll()` supports listing. `GET /roles` and `POST /roles` are ADMIN-only.
`RoleDto` documents/validates a non-empty string name. The DB migration seeds
ADMIN, DOCTOR, and PATIENT. The TypeScript `RoleName` constants are internal
server policy constants; role rows still live in PostgreSQL.

`POST /roles` accepts any non-empty role name at DTO level, but the guards and
application flows are written around ADMIN, DOCTOR, and PATIENT. Adding a new
database role alone does not implement new permissions.

### Department and Doctor modules

Both modules expose directory reads only; there are no create/update/delete
controllers.

- `GET /departments` returns active departments alphabetically.
- `GET /doctors` returns active doctors whose department is also active.
- `GET /doctors?departmentId=1` filters by a positive integer ID. The service
  validates the filter and joins each doctor to the department.
- Seeded doctors start as directory records. The migration adds a nullable,
  unique `doctors.user_id` foreign key so an administrator can link a doctor
  profile to its DOCTOR login account.

### Appointment module

`AppointmentModule` registers Appointment, Doctor, and User repositories. The
controller uses both JWT and role guards.

`CreateAppointmentDto` validates:

- `doctorId`: integer greater than zero.
- `appointmentDate`: ISO date string.
- `appointmentTime`: 24-hour `HH:mm` or `HH:mm:ss`.
- `reason`: optional string, maximum 1000 characters.

`AppointmentService.create(patientId, dto)`:

1. Finds an active doctor whose department is active and loads the department.
2. Returns 404 if no active doctor is found.
3. Normalizes `HH:mm` for local date-time comparison and rejects invalid or
   non-future appointment dates/times with 400.
4. Finds the patient by the ID supplied from the verified JWT, not the body.
5. Builds an appointment with trimmed reason or `null` and status `PENDING`.
6. Saves the row and reloads it with safe patient fields, doctor, and
   department.
7. Maps a unique-slot PostgreSQL error to `409 Conflict`.

`findMine(patientId)` filters using the authenticated patient ID. `findAll()`
is used by the admin view; it accepts optional positive `doctorId` and
`patientId` filters. Results sort by date/time descending. `count()` returns
the total number of appointments.

Routes:

- `POST /appointments`: PATIENT only.
- `GET /appointments/my`: PATIENT only.
- `GET /doctors/me/appointments`: DOCTOR only; resolves the caller's linked
  doctor profile and returns appointments for that profile.

### Admin module

Admin dashboard, patient, and appointment endpoints require a valid JWT and
ADMIN role:

- `GET /admin/dashboard/stats`: parallel counts of PATIENT-role users, active
  doctors, active departments, and all appointments.
- `GET /admin/patients`: returns patient-role users with only ID, username, and
  email selected.
- `GET /admin/appointments?doctorId=1&patientId=12`: delegates to appointment
  filtering.
- `PATCH /admin/doctors/:doctorId/account`: links a DOCTOR-role user to an
  existing doctor profile. It rejects users without the DOCTOR role and
  duplicate profile/account links.

The administrator's Doctor/Patient views continue to use the admin appointment
filters. The DOCTOR dashboard uses the separate scoped endpoint above; it
cannot call the admin patient or all-appointments endpoints.

## 6. DTOs and validation

A DTO (Data Transfer Object) describes the shape of data crossing an API
boundary. In this application class-validator decorators perform validation;
Swagger decorators describe request/response shapes. The global pipe rejects
unknown properties (`forbidNonWhitelisted`) and transforms DTOs.

| DTO | Fields and rules |
|---|---|
| `CreateRegisterDto` | `username`: string, non-empty; `useremail`: email, non-empty; `userpassword`: string, at least 8 characters. No public `role` field. |
| `CreateLoginDto` | `useremail`: valid non-empty email; `userpassword`: non-empty string. |
| `CreateUserDto` | Admin account creation: username, email, password (minimum 8), optional roles array. |
| `RoleDto` | Non-empty string `name`. |
| `CreateAppointmentDto` | Positive integer doctor ID, ISO date, 24-hour time, optional reason up to 1000 characters. |
| `DoctorFilterDto` | Optional positive integer text value `departmentId`. |
| `AdminAppointmentFilterDto` | Optional positive integer text values `doctorId` and `patientId`. |
| Response DTOs | Swagger schemas for safe user/auth data, departments, doctors, appointments, and dashboard counts. They omit password hashes. |

`@ApiProperty` / `@ApiPropertyOptional` feed Swagger. `@IsEmail`,
`@IsString`, `@IsNotEmpty`, `@MinLength`, `@IsDateString`, `@IsInt`,
`@Min`, `@Matches`, `@IsOptional`, and `@MaxLength` feed validation. The `!`
on required DTO class fields is TypeScript's definite-assignment assertion; it
does not assign a runtime default.

For example, adding `patientId` to the public appointment body is not how
ownership is selected. The controller reads the patient ID from the validated
JWT. Unknown or invalid DTO data gets a 400 response before service logic.

## 7. Entities and PostgreSQL design

An entity is a TypeORM class mapped to a database table. Primary keys uniquely
identify rows; foreign keys enforce valid relationships.

| Application table | Entity | Important columns and constraints |
|---|---|---|
| `user` | `User` | Serial PK `id`; `username`; unique `useremail`; `userpassword` bcrypt hash. |
| `role` | `Role` | Serial PK `id`; unique `name`. |
| `user_roles_role` | Created by TypeORM `@JoinTable` / migration | `userId`, `roleId`; composite PK and two FKs; indexes on both FKs. |
| `departments` | `Department` | Serial PK; unique `department_name`; nullable description; `is_active` default true. |
| `doctors` | `Doctor` | Serial PK; unique `doctor_name`; specialization; `department_id` FK; `is_active`; department FK index. |
| `appointments` | `Appointment` | Serial PK; `patient_id` FK to user; `doctor_id` FK to doctor; date/time; nullable reason; status; timestamps. Unique doctor/date/time slot index; patient/date index; status CHECK constraint. |
| `revoked_tokens` | `RevokedToken` | UUID `jti` primary key; `expires_at`; expiry index. Stores revoked access-token IDs. |

There is no standalone Patient entity/table. There are six domain tables, one
security table (`revoked_tokens`), and TypeORM's separate migration-history
infrastructure table.

### Relationships

<!-- mermaid-checked: every attribute is `<type> <name> [<key>] ["<description>"]` with at most one of PK/FK/UK, no \n in descriptions, no {} in descriptions, every relationship label is double-quoted -->
```mermaid
erDiagram
    User }o--o{ Role : "assigned through user_roles_role"
    Department ||--o{ Doctor : "contains"
    User ||--o{ Appointment : "books as patient"
    Doctor ||--o{ Appointment : "is selected for"
    RevokedToken {
        string jti PK
        datetime expiresAt
    }
    User {
        int id PK
        string username
        string useremail UK
        string userpassword
    }
    Role {
        int id PK
        string name UK
    }
    Department {
        int id PK
        string departmentName UK
        string description
        boolean isActive
    }
    Doctor {
        int id PK
        string name UK
        string specialization
        int departmentId FK
        boolean isActive
    }
    Appointment {
        int id PK
        int patientId FK
        int doctorId FK
        date appointmentDate
        time appointmentTime
        string reason
        string status
    }
```

- User ↔ Role is many-to-many. The physical `user_roles_role` table stores each
  assignment as one row and prevents duplicates with its composite primary key.
- Department → Doctor is one-to-many. Each doctor references one department.
  `ON DELETE RESTRICT` protects departments that still have doctors.
- User → Appointment is one-to-many. The appointment `patient_id` references
  the user account.
- Doctor → Appointment is one-to-many. `doctor_id` references the doctor.
  Department comes through the doctor, avoiding duplicate department data in
  the appointment row.

### Basic PostgreSQL queries

```sql
SELECT id, name FROM "role" ORDER BY name;

SELECT id, department_name, is_active
FROM departments
ORDER BY department_name;

SELECT d.id, d.doctor_name, d.specialization, dep.department_name
FROM doctors AS d
JOIN departments AS dep ON dep.id = d.department_id
ORDER BY dep.department_name, d.doctor_name;

SELECT a.id, u.username, d.doctor_name, a.appointment_date,
       a.appointment_time, a.status
FROM appointments AS a
JOIN "user" AS u ON u.id = a.patient_id
JOIN doctors AS d ON d.id = a.doctor_id
ORDER BY a.appointment_date, a.appointment_time;
```

`"user"` and quoted `"userId"`/`"roleId"` matter because those identifiers are
quoted/case-sensitive in the schema. Do not select or share real patient data
when demonstrating.

### Delete or deactivate a doctor

To delete one doctor by primary key:

```sql
DELETE FROM doctors
WHERE id = 5
RETURNING id, doctor_name;
```

The appointment table has an `ON DELETE RESTRICT` foreign key to doctors. If
that doctor has appointments, PostgreSQL rejects the delete to preserve
appointment history. In that case, deactivate the directory entry instead:

```sql
UPDATE doctors
SET is_active = FALSE
WHERE id = 5
RETURNING id, doctor_name, is_active;
```

The current API has no doctor-delete endpoint; these are direct PostgreSQL
queries. Replace `5` with the intended doctor ID and check the returned row
before relying on the change.

## 8. Migrations and database connection

A migration is a versioned database change with an `up()` method to apply it and
a `down()` method to reverse it. TypeORM records executed migrations in its
migrations table and applies only pending migrations.

Current migrations, in order:

1. `1796919970000-seed-departments-and-doctors.ts`: creates departments and
   doctors, adds the department index, and inserts five departments and five
   directory doctors.
2. `1796921500000-create-user-role-schema-and-seed-roles.ts`: creates user,
   role, and user-role tables and seeds ADMIN, DOCTOR, and PATIENT.
3. `1796925000000-create-appointments-table.ts`: creates appointment fields,
   foreign keys, status check, and indexes.
4. `1796940000000-create-revoked-tokens-table.ts`: creates storage for revoked
   JWT IDs and an expiry index.
5. `1796950000000-link-doctors-to-user-accounts.ts`: adds a nullable unique
   `doctors.user_id` foreign key to associate doctor profiles with login users.

The catalog migration's `down()` drops doctor and department tables. The
user-role migration's `down()` drops assignments, users, and roles. The
appointment migration's `down()` drops appointments; the revocation
migration's `down()` drops revoked-token records. Review data loss before
reverting.

`synchronize: false` is important: entities do not silently mutate production
schema at startup. `data-source.ts` loads `.env` with dotenv for CLI migrations;
runtime configuration is loaded through ConfigModule. TypeOrmModule connects
NestJS using the `pg` driver and the same database settings. `reflect-metadata`
supports decorator metadata.

Do not confuse migration commands with migration execution:

- `migration:create` creates an empty script.
- `migration:generate` compares entity metadata to a configured database and
  proposes a script.
- `migration:run` applies pending scripts.
- `migration:revert` runs the latest migration's `down()`.

The source files establish what should be migrated. Confirm applied state in
the TypeORM migration table before claiming that a particular database has
already been migrated.

## 9. Password hashing, authentication, and JWT

### bcrypt

Passwords should not be stored as readable text. The user service calls
`bcrypt.hash(password, 10)` before saving. bcrypt creates a salted one-way hash;
`bcrypt.compare(enteredPassword, storedHash)` checks a login without decrypting
the original. Hashing is not encryption: the original password is not
recovered from the hash.

### Registration

1. `RegisterForm` checks email and password on the client and calls
   `registerPatient`.
2. Axios posts JSON to `/auth/register`.
3. `CreateRegisterDto` validates username/email/password.
4. `AuthController` delegates to AuthService.
5. AuthService normalizes email, rejects duplicates, loads PATIENT from the
   role table, and calls UserService.
6. UserService bcrypt-hashes and saves the user plus relation.
7. The API returns safe profile fields. Registration does not log the user in.

The frontend currently checks for password length at least 8 plus letters and
numbers. The server DTO checks minimum length 8 but does not enforce the same
letters-and-numbers rule; server-side validation is authoritative for the
rules actually implemented.

### Login

The login form calls `loginUser({ useremail, userpassword })`. AuthService loads
the user and roles by normalized email, compares bcrypt, signs a 15-minute JWT,
and returns:

```json
{
  "access_token": "<signed-token>",
  "user": {
    "id": 12,
    "username": "Sample Patient",
    "useremail": "patient@example.com",
    "roles": ["PATIENT"]
  }
}
```

React stores the token as `authToken` and profile/roles as `authUser` in
`localStorage`, then navigates according to the returned role.

### JWT

A JWT is typically represented as:

```text
header.payload.signature
```

- Header: token type and signing algorithm metadata.
- Payload: claims such as `sub`, email, username, and roles.
- Signature: lets the server detect tampering when it verifies with
  `JWT_SECRET`.

The JWT is signed, not encrypted by default. Anyone holding it can decode its
payload, so do not put passwords or sensitive medical details in it. It
includes a unique `jti` claim. The frontend sends it as
`Authorization: Bearer <token>`. Passport verifies the signature and checks
that the `jti` is not present in `revoked_tokens`. Missing, invalid, expired,
or revoked tokens are rejected with 401.

`jti` means **JWT ID**: a unique UUID identifying one issued token. It is not
the user ID or the token itself. `exp` is the token expiry timestamp. Logout
stores the token's `jti` until `exp`, which lets the API reject that exact token
before its normal expiry.

`POST /auth/logout` uses the current Bearer token, stores its `jti` and `exp`
in the revocation table, and returns a success message. Revocation applies to
that token only; a token from another login/device remains active until it
expires or is separately logged out. The database lookup is performed during
JWT validation, so the revocation migration must be applied before using
authenticated routes after this change.

The current frontend stores JWTs in localStorage, which is convenient but
exposed to JavaScript if an XSS vulnerability exists. A more hardened
production design could consider HttpOnly, Secure, SameSite cookies and
additional browser security controls.

## 10. Authorization and role-based access control

Authentication answers **who are you?** Authorization answers **what may you
do?**

1. `@Roles(...roles)` stores required roles as metadata.
2. `JwtAuthGuard` validates the Bearer token and sets `request.user`.
3. `RolesGuard` reads required metadata through Reflector and checks whether
   `request.user.roles` contains a required role.
4. If the role is missing, Nest denies access (typically 403); if the token is
   absent/invalid, JWT auth denies access (401).

The frontend's `ProtectedRoute` provides navigation convenience, but it is not
a security boundary. A user can edit localStorage or call the API directly; the
backend guards still enforce protected endpoint access.

Current policy:

- `POST /appointments` and `GET /appointments/my`: PATIENT.
- `/admin/*`, `/user`, `/roles`: ADMIN.
- `GET /doctors/me/appointments`: DOCTOR.
- `GET /auth/profile`: any valid JWT.
- Department and doctor directory GET routes: public.
- React admin and patient dashboard routes require ADMIN. The Doctor dashboard
  permits ADMIN (for the existing admin filter view) and DOCTOR (for the
  caller's own linked profile).

Patient ownership is enforced on the backend: the controller passes
`request.user.userId` to the service, and `findMine` filters on that ID. A
client-supplied patient ID is not accepted for creating an appointment.

Doctor appointment ownership is resolved by looking up `doctors.user_id` using
the authenticated user ID, then filtering appointments by that profile's
`doctors.id`. A doctor account must be linked before the endpoint can return
appointments; an unlinked account gets a clear not-found response. The
frontend's route guard is only a navigation convenience; the API role guard is
the security boundary.

## 11. React and Axios integration

`src/api.ts` creates one Axios client with the base URL
`VITE_API_URL || http://localhost:3003`.

- Request interceptor: reads `authToken` and attaches a Bearer header.
- Response interceptor: returns successful Axios responses unchanged; on
  failures it converts Nest validation-message arrays, server messages, and
  network failures to readable `Error` messages.
- `apiRequest()` sends the method/body/params and returns `response.data`.
- Named functions (`getDepartments`, `getDoctors`, `registerPatient`,
  `loginUser`, `logoutUser`, `createAppointment`, and admin functions) keep
  components from repeating URL and authentication setup.

The login component stores the returned token/profile. Appointment component
loads catalog data with `Promise.all`, tracks loading/error/submission state,
and shows toast messages. The Axios interceptor attaches a token whenever one
exists, including on public requests; the backend still decides whether the
endpoint needs authentication.

The frontend test `tests/api.test.ts` checks catalog URLs/filters, Bearer token
attachment, that appointment creation does not send patient ID, the logout
request, and server/network error handling.

The dashboard's Sign out button awaits `POST /auth/logout`, then clears both
`authToken` and `authUser` and navigates to `/Login`. If the API cannot confirm
revocation, it still clears this browser's session but displays a warning that
the server-side token may remain valid until expiry.

The appointment confirmation page also provides a Log out button after
booking; it uses the same shared logout flow and does not cancel the saved
appointment.

## 12. CORS in this project

CORS (Cross-Origin Resource Sharing) is a browser rule. The frontend at
`http://localhost:3000` and API at `http://localhost:3003` are different
origins because their ports differ. For a JSON POST or Authorization header,
the browser may send an `OPTIONS` preflight first.

`main.ts` enables CORS for `process.env.FRONTEND_URL`, defaulting to
`http://localhost:3000`. If React chooses another port or uses `127.0.0.1`, set
`FRONTEND_URL` to the exact browser origin and restart the API. CORS errors
should be diagnosed from the browser's reported Origin and OPTIONS response;
they are not database errors.

**Interview line:** “My React and NestJS servers use different ports, so the
browser treats the request as cross-origin. I enable CORS in NestJS for the
exact frontend origin through `FRONTEND_URL`; the API still authenticates and
authorizes the request independently.”

## 13. Live demonstration script

Use synthetic accounts and appointments only.

### Start and introduce

Say:

> “I’ll show MediBook as a patient first: registration, login, directory
> browsing, and appointment persistence. Then I’ll show the administrator
> dashboard and the doctor dashboard, which is scoped to the logged-in
> doctor's linked profile.”

Start PostgreSQL, apply pending API migrations, run `npm run start:dev` in the
API repository, then `npm start` in the frontend repository. Confirm API URL
and Swagger at `http://localhost:3003/api`; open React at
`http://localhost:3000`.

### Patient demo

1. Register a synthetic user. Expected API: `POST /auth/register`, status 201;
   response contains safe fields and PATIENT, not a password hash.
2. Log in. Expected endpoint: `POST /auth/login`; response contains a JWT and
   user/roles. The UI stores them in localStorage.
3. Open appointment booking. The UI fetches departments and doctors.
4. Choose a future date/time and doctor; submit. The UI sends only doctor/date/
   time/reason. The server derives patient ID from JWT.
5. Show the confirmation response. To show persistence, query appointment
   rows using the SQL in section 7.
6. On an administrator dashboard, click Sign out. The UI calls
   `POST /auth/logout`, clears localStorage, and returns to `/Login`. A later
   API request with the same token should receive 401.

The API has `GET /appointments/my`, but the current frontend does not show a
history list that calls it.

### Admin demo

An ADMIN account is not created by a shared default password. Public registration
creates PATIENT. A trusted local account must be promoted using the role
assignment SQL in the existing [database guide](../../pb-sol-api/.github/modernize/assessment/engines/facts/data-architecture.md)
before the admin demo.

Log in as ADMIN; show counts and all appointments. The Doctor and Patient views
remain administrator-operated filters. The separate DOCTOR dashboard uses the
linked account/profile relationship to show that doctor's appointments only.

### Doctor demo

Doctor login accounts are not created by public registration; that flow always
assigns PATIENT. Before the demo, use an existing account with the DOCTOR role,
apply the latest migrations, and have an ADMIN link it to the correct profile:

```http
PATCH /admin/doctors/{doctorId}/account
Authorization: Bearer <admin-token>
Content-Type: application/json

{"userId": 12}
```

Log in with that doctor account. The frontend calls
`GET /doctors/me/appointments`; the API resolves the caller's linked profile
and returns its appointments with patient details. If the account is not
linked, the API reports that no doctor profile is linked rather than showing
the entire patient directory.

## 14. Success/failure scenarios and verification status

| Scenario | Implemented behavior | Status / caveat |
|---|---|---|
| Register new patient | PATIENT assigned by server; password hashed. | AuthService unit test covers default PATIENT assignment. |
| Duplicate email | ConflictException, normally 409. | AuthService unit test covers duplicate rejection. |
| Login wrong password | 401 with generic invalid-credentials message. | Auth code inspected; do not claim a live request was tested. |
| Public directory reads | Active departments/doctors returned. | Axios helper tests check request construction, not a live database response. |
| Patient books future appointment | Saves appointment as PENDING, returns joined data. | Controller ownership test and DTO time-format tests exist; no live end-to-end booking verification is documented here. |
| Patient views own appointments | `GET /appointments/my` filters using token user ID. | Backend route exists; frontend currently has no page invoking it. |
| Admin dashboard reads | Stats, patient list, appointment list/filter. | Implemented in controller/service; live behavior depends on an ADMIN account and migrated DB. |
| Doctor views own appointments | `GET /doctors/me/appointments` filters through the linked doctor profile. | Implemented; live result requires a migrated DB and a linked DOCTOR account. |
| Change appointment status | No update endpoint/UI exists. | Not implemented. |
| Invalid DTO | Global ValidationPipe rejects invalid/extra fields with 400. | Code configured; individual live cases should be tested before claiming. |
| Past appointment | Backend rejects with 400; frontend now prevents past date/time and shows a message. | DTO format tests/builds passed; end-to-end browser check not documented. |
| Invalid/inactive doctor | Appointment service returns 404. | Code inspected; live case not documented as tested. |
| Duplicate doctor/time slot | Unique DB index; 23505 translated to 409. | Code/migration inspected; live duplicate case not documented as tested. |
| Missing/invalid JWT | JWT guard rejects with 401. | Guard/strategy inspected; live request not documented as tested. |
| Patient calls admin API | RolesGuard denies non-ADMIN with 403. | RolesGuard unit test checks ADMIN allowed and PATIENT denied. |
| Logout | `POST /auth/logout` adds the current `jti` to `revoked_tokens`; subsequent uses of that token receive 401. | Requires the revocation migration; run an API request after logout to verify in the configured database. |
| Doctor calls another doctor's data | Endpoint derives doctor profile from authenticated user ID; no doctor ID is accepted from the client. | Scoped in implementation; verify with two linked doctor accounts before claiming live isolation testing. |

### Tests and build evidence

The focused checks run during implementation include:

- API `npm run build`.
- Frontend `npm run build` (build succeeds; it has an existing `==` lint
  warning in `LogIn.js` and stale Browserslist data warning).
- Backend tests for auth registration, roles guard, appointment controller
  ownership, appointment DTO time formats, and auth-token revocation.
- Frontend Axios API-client tests, including the logout request.

Do not state “all tests pass”: the full suites were not established as clean.
The current frontend validation uses Vitest and covers API request contracts,
route access, authentication, booking, and dashboard behavior. Backend test
gaps and live PostgreSQL/browser booking verification remain separate from
those frontend checks.

## 15. Important code walkthroughs

### `main.ts`

1. `NestFactory.create(AppModule)` builds the dependency-injected application.
2. `ValidationPipe` validates DTOs globally, transforms values, strips
   unlisted values, and rejects unknown properties.
3. `enableCors` allows the configured frontend origin.
4. `DocumentBuilder` sets Swagger title/version and Bearer authentication.
5. `SwaggerModule.setup('api', ...)` mounts the UI at `/api`.
6. `app.listen(PORT)` starts the server; bootstrap logs API and Swagger URLs.

### `AppModule`

1. `ConfigModule.forRoot({ isGlobal: true })` loads environment settings.
2. `TypeOrmModule.forRoot(...)` configures PostgreSQL/pg and entity discovery.
3. `synchronize: false` prevents automatic schema changes.
4. Feature modules are imported so their controllers/services are registered.

### `RolesGuard`

1. Reflector reads the `@Roles` metadata from handler/class.
2. If the route has no required-role metadata, the guard allows it.
3. Otherwise it reads `request.user.roles`.
4. It returns true when at least one role intersects; false denies access.

### Logout flow

1. Login adds a unique UUID `jti` to the signed JWT.
2. `POST /auth/logout` requires the JWT guard, so the token is verified first.
3. AuthService deletes expired revocation records and inserts the current `jti`
   with the JWT expiry.
4. Every later JWT validation checks that table and rejects the revoked token.
5. The dashboard clears localStorage and navigates to login even if the API
   request fails; on failure it warns that server revocation may not have
   completed.

### `api.js`

1. Read API base URL from `VITE_API_URL`, else localhost:3003.
2. Create one Axios instance.
3. Request interceptor reads localStorage token and sets Authorization.
4. Response interceptor returns successes or maps server/network errors.
5. `apiRequest` centralizes request setup and returns only response data.
6. Endpoint helper functions define API paths and query parameters.

### `Appointment.js`

1. React state tracks selected doctor/date/time/reason and loading/errors.
2. An effect fetches departments and doctors together.
3. Department selection filters the doctor list.
4. A local minimum date/time and submit-time comparison reject past slots
   before calling the API.
5. `createAppointment` sends the DTO; no patient ID is included.
6. Success navigates to the confirmation page with API response state; errors
   display the Axios-normalized message.

## 16. Real issues and lessons

| Issue | Root cause / fix | Verification and honest status |
|---|---|---|
| TypeScript `TS5103` | `ignoreDeprecations: "6.0"` was unsupported by installed TS 5.9.3; changed it to `"5.0"`. | API build passed. |
| CORS during registration | Browser origin may differ by port/hostname; Nest permits `FRONTEND_URL`, default localhost:3000. | The configuration is in source; a live registration must be verified at the actual frontend origin. |
| API/frontend port confusion | API `.env` has PORT 3003; React dev server defaults to 3000; Axios baseURL targets 3003. | Startup logs print localhost API and Swagger URLs. |
| Appointment 400 | Backend rejects date/time not in future; prior form allowed selecting past values. | Added min date/time and client-side message; backend retained validation. DTO accepts `HH:mm` and `HH:mm:ss`; builds and DTO tests pass. |
| DTO initialization diagnostics | Required DTO fields are framework-populated; added definite-assignment assertions. | API build passed. |
| API integration readability | Replaced the shared fetch wrapper with Axios instance request/response interceptors. | Four focused API-client tests and frontend build passed. |
| Swagger body/response visibility | Added request/response DTO metadata and route documentation. | Build verifies code compiles; live `/api-json` schema verification was not performed. |

## 17. Interview questions and answers

### What is NestJS, and why use it instead of Express?

**Short:** NestJS is a Node.js framework that structures APIs around modules,
controllers, and providers. I chose its conventions to organize MediBook's
auth, user, catalog, appointment, and admin responsibilities.

**Example:** `AppointmentController` handles HTTP routes while
`AppointmentService` owns the booking rules. Express can do the same, but its
team chooses more of the structure and DI setup.

### What is a DTO?

**Short:** A DTO defines and validates data crossing the API boundary.

**Example:** `CreateAppointmentDto` requires a positive doctor ID, ISO date,
valid 24-hour time, and optional reason. Invalid input is rejected before the
service runs.

### What is an entity?

**Short:** An entity is a TypeORM class mapped to a database table.

**Example:** `Appointment` maps date/time/status and patient/doctor relations
to the `appointments` table.

### What are controller, service, and dependency injection?

**Short:** A controller handles HTTP, a service owns application logic, and
dependency injection lets Nest construct and supply providers.

**Example:** Nest injects TypeORM repositories into AppointmentService; the
controller passes the JWT user's ID and validated DTO to it.

### What is TypeORM?

**Short:** TypeORM is an ORM that maps TypeScript entities to relational
database operations.

**Example:** `appointmentRepository.save()` inserts the booking; query builders
join patient, doctor, and department for the response.

### What is PostgreSQL?

**Short:** PostgreSQL is the relational database storing MediBook's accounts,
roles, directory records, and appointments.

**Example:** Foreign keys ensure an appointment points to an existing user and
doctor.

### What are primary and foreign keys?

**Short:** A primary key uniquely identifies a row; a foreign key references a
valid row in another table.

**Example:** `appointments.patient_id` points to `"user".id`.

### Why use a many-to-many relationship and `user_roles_role`?

**Short:** One account may have several roles, and each role can belong to
many accounts, so the join table stores each assignment as a row.

**Example:** `(userId, roleId)` has a composite key and foreign keys, avoiding
duplicate or invalid assignments.

### What is authentication vs authorization?

**Short:** Authentication verifies identity; authorization checks permissions.

**Example:** JwtAuthGuard verifies a Bearer JWT; RolesGuard checks whether the
claims include ADMIN or PATIENT as required.

### What is a Guard?

**Short:** A Guard allows or denies a request before the controller handler.

**Example:** A PATIENT token cannot access an ADMIN controller route.

### What is a custom decorator?

**Short:** A custom decorator packages metadata or behavior for reuse.

**Example:** `@Roles(RoleName.ADMIN)` stores the required role; RolesGuard reads
that metadata.

### What is bcrypt?

**Short:** bcrypt is a salted, one-way password-hashing function.

**Example:** UserService stores `bcrypt.hash(password, 10)` and login checks it
with `bcrypt.compare`.

### What is JWT?

**Short:** JWT is a signed token carrying claims that the server can verify.

**Example:** MediBook includes user ID, email, username, and role names; the
token expires after 15 minutes.

### What are JWT's three parts?

**Short:** Header, payload, and signature.

**Example:** The payload identifies the user and roles; the signature proves it
was created with the configured secret. The payload is not encrypted.

### How does React communicate with NestJS?

**Short:** The React components call named functions in a shared Axios client.

**Example:** `getDoctors(departmentId)` sends GET `/doctors` with an optional
query parameter; the interceptor adds the token if present.

### What is an Axios interceptor?

**Short:** A request interceptor changes outgoing requests centrally; a
response interceptor centralizes success/error handling.

**Example:** MediBook's request interceptor adds the Bearer token, and the
response interceptor turns Nest error bodies into readable UI errors.

### What is a migration?

**Short:** A migration is a versioned, reviewable database change.

**Example:** `migration:run` creates the application tables and seeds roles and
directory data; `synchronize` is disabled.

### How is appointment ownership protected?

**Short:** The API uses the verified JWT user's ID, not an ID supplied by the
browser.

**Example:** POST `/appointments` calls the service with `request.user.userId`;
GET `/appointments/my` filters by that same ID.

### How do you handle API errors?

**Short:** The Axios response interceptor extracts server messages or gives a
network connection error; components display it with a toast or alert.

**Example:** Duplicate registration returns a conflict message; the registration
component displays it.

### How do you test the project?

**Short:** Vitest tests focused frontend behavior, and build commands verify
compilation.

**Example:** Tests cover patient-default registration, role checking,
appointment ownership, time DTO formats, and Axios headers/errors. The entire
end-to-end flow still needs a verified live run.

### How do you protect patient information?

**Short:** Passwords are hashed, password hashes are omitted from API responses,
and patient appointment queries use authenticated identity.

**Example:** Appointment responses include patient name/email and reason for
authorized views; treat these as sensitive and use synthetic data in demos.
Field-level encryption/masking is not implemented.

## 18. Telugu quick explanations

### Project

> “MediBook అనేది online doctor appointment booking app. React frontend,
> NestJS REST API, PostgreSQL database వాడాను. Patient register/login చేసి
> department, doctor ఎంచుకుని future appointment book చేయగలరు.”

### Architecture

> “React component Axios ద్వారా API call చేస్తుంది. NestJS controller request
> తీసుకుంటుంది; guard authentication/role check చేస్తుంది; DTO validation
> అవుతుంది; service business logic అమలు చేసి TypeORM ద్వారా PostgreSQLలో
> data save/read చేస్తుంది. Response మళ్లీ Reactకి వస్తుంది.”

### Authentication / authorization

> “Authentication అంటే user ఎవరో verify చేయడం; authorization అంటే ఆ userకి
> ఏ permission ఉందో check చేయడం. Loginలో bcrypt password compare చేసి JWT
> ఇస్తాం. JwtAuthGuard token verify చేస్తుంది; RolesGuard role check చేస్తుంది.”

### Logout

> “Logout button `POST /auth/logout` APIని call చేసి current JWT యొక్క `jti`ని
> databaseలో revoke చేస్తుంది. తర్వాత అదే tokenతో API call చేస్తే 401 వస్తుంది.
> API అందుబాటులో లేకపోతే browser localStorage clear అవుతుంది, కానీ server
> revocation confirm కాలేదని warning చూపిస్తాం.”

### Database

> “User, Role, Department, Doctor, Appointment tables ఉన్నాయి. User-role
> many-to-many relation కోసం `user_roles_role` join table ఉంది. Appointmentలో
> patient user ID, doctor ID foreign keys. Separate patient table లేదు.”

### Honest scope statement

> “Doctor accountకి DOCTOR role ఉండటం మాత్రమే appointment profileని గుర్తించదు.
> `doctors.user_id` ద్వారా login accountని doctor profileతో link చేస్తాం. Doctor
> login అయినప్పుడు `/doctors/me/appointments` endpoint JWT user ID ఆధారంగా
> appointments filter చేస్తుంది. Admin dashboard and patient booking flow
> అలాగే ఉంటాయి. Appointment status update endpoint ఇంకా implement కాలేదు.”

## 19. Two-minute final explanation

> MediBook is a React and NestJS application for booking doctor appointments.
> The React app uses a shared Axios client to call the API. Its request
> interceptor attaches a Bearer JWT, and its response interceptor formats
> backend and network errors.
>
> The NestJS API is organized into modules. Controllers expose routes, DTOs
> validate incoming data, guards authenticate and authorize requests, and
> services contain business logic. TypeORM repositories read and write
> PostgreSQL data.
>
> Public registration always assigns PATIENT. UserService stores bcrypt
> hashes, and login returns a 15-minute signed JWT containing the user's ID
> and role claims. The role table is connected to user through the
> `user_roles_role` many-to-many table.
>
> The database also has departments, doctors, and appointments. A doctor
> belongs to one department. An appointment references a patient user and a
> doctor, and a database unique index prevents the same doctor slot from being
> booked twice. The patient's ID comes from the JWT rather than the request
> body.
>
> The current app supports patient registration and booking, administrator
> dashboard reads, and a doctor dashboard scoped to appointments for the
> doctor's linked profile. Appointment `patient_id` references a user and
> `doctor_id` references a doctor profile; `doctors.user_id` connects that
> profile to its login account. An administrator links existing DOCTOR accounts
> to profiles. Patient registration/booking and administrator views retain their
> existing behavior. Appointment status updates are not implemented. I use
> migrations rather than automatic schema synchronization so database changes
> are versioned and reviewable.

## 20. Final checklist before the interview

- [ ] Confirm the API `.env` points to the intended local PostgreSQL database;
      never show the password or JWT secret.
- [ ] Confirm migrations have run by checking the TypeORM migrations table and
      required application tables.
- [ ] Apply all migrations, including the latest doctor-account-link migration;
      link the demo DOCTOR account to the correct profile before testing the
      doctor dashboard.
- [ ] Start API and frontend; verify `http://localhost:3003/api` and
      `http://localhost:3000`.
- [ ] Use synthetic patient data and a future appointment slot.
- [ ] Prepare an ADMIN account safely; no default ADMIN account is seeded.
- [ ] Confirm the doctor dashboard displays only appointments for its linked
      doctor profile; test a second doctor account before claiming isolation.
- [ ] Do not claim appointment status updates,
      full-suite test success, or end-to-end success unless you have tested
      each one.
- [ ] Be ready to explain what the project does **not** yet implement.
- [ ] When deleting a doctor, check appointment references first; prefer
      deactivation if appointment history must be retained.
