# MediSlot — appointment booking system

MediSlot is a small hospital appointment system: patients book a doctor's slot, pay the
consultation fee (video visits are 10% cheaper), and track their visits; doctors open a
separate panel to move appointments through the consultation pipeline.

```
frontend/   Vite + React 18 single-page app (routing, auth context, appointment UI)
backend/    Express + MongoDB REST API (JWT auth, validation, 8 endpoints)
```

## Requirements

- Node.js 18+ (built and verified on Node 22)
- npm 9+
- MongoDB running locally on `mongodb://localhost:27017/medislot`

## Run the backend

```bash
cd backend
npm install
cp .env.example .env      # then set the values below
npm run seed              # 3 doctors + 2 accounts + 5 sample appointments
npm start                 # http://localhost:5000/api/v1
```

| Variable | Meaning | Default |
|---|---|---|
| `PORT` | HTTP port | `5000` |
| `MONGODB_URI` | Mongo connection string | `mongodb://localhost:27017/medislot` |
| `JWT_SECRET` | HMAC secret for signing tokens | — (required) |
| `JWT_EXPIRES_IN` | Token lifetime | `1h` |
| `CORS_ORIGIN` | Comma-separated allowed browser origins | `http://127.0.0.1:5173,http://localhost:5173` |

Seeded accounts:

| Role | Email | Password |
|---|---|---|
| patient | `patient@medislot.test` | `Patient@123` |
| doctor | `dr.arjun@medislot.test` | `Doctor@123` |

`npm run db:check` prints the collections and document counts the API is actually writing to.

## Run the frontend

```bash
cd frontend
npm install
cp .env.example .env
npm run dev               # http://127.0.0.1:5173
```

`VITE_API_URL` (default `http://localhost:5000`) is the only frontend variable.

## API

Base path `/api/v1`. Every response is JSON with `success` and, on failure, a `message`.
Errors never include a stack trace, and password hashes are never returned.

| # | Method & path | Access | Success | Failure codes |
|---|---|---|---|---|
| 1 | `POST /auth/register` | public | 201 `{ token, user }` — always a patient | 400 validation, 409 email already registered |
| 2 | `POST /auth/login` | public | 200 `{ token, user }` | 400 missing field, 401 bad credentials |
| 3 | `GET /doctors` | public | 200 `{ doctors }` | — |
| 4 | `POST /appointments` | patient | 201 `{ appointment }` | 400 validation / unavailable doctor, 404 unknown doctor, 409 slot taken |
| 5 | `GET /appointments/my` | patient | 200 `{ appointments }` | 401 |
| 6 | `PATCH /appointments/:id/cancel` | patient, owner | 200 `{ appointment }` | 400 not booked, 401, 403 not owner, 404 |
| 7 | `GET /appointments` | doctor | 200 `{ appointments }` | 401, 403, 404 no doctor profile |
| 8 | `PATCH /appointments/:id/status` | doctor, own queue | 200 `{ appointment }` | 400 not the next status, 401, 403, 404 |
| 9 | `GET /health` | public | 200 `{ status, database }` | — |

`POST /auth/register` takes `{ name, email, password }`: the password is hashed with bcrypt
(cost 10) and the stored role is forced to `patient`, so a `role: "doctor"` in the body is
ignored. The response includes a token, so a new patient can go straight to booking.

Notes:

- `POST /appointments` accepts `{ doctorId, date, timeSlot, visitType }` — the fee is computed
  on the server from the doctor's `consultationFee`, so a client-sent `fee` is ignored.
- `PATCH /:id/status` only moves forward: `booked → checked-in → in-consultation → completed`.
  Cancelling is a separate route and is only allowed while the appointment is `booked`.
- The same doctor cannot hold two live appointments in the same slot on the same day (409).

### Middleware order

`cors → express.json → requestLogger (global, logs method, URL, status and duration on
res.on('finish')) → /api/v1 router (authGuard → authorize(...roles) → validateAppointment)
→ notFound (404) → errorHandler (single exit, `{ success: false, message }`)`.

## Data model (Task 4)

Three Mongoose schemas, all with `{ timestamps: true }`.

**User** — `users`

| Field | Type | Rules |
|---|---|---|
| `name` | String | required, trimmed, 2–80 chars |
| `email` | String | required, unique, lowercased, regex format check |
| `passwordHash` | String | required, `select: false`, bcrypt cost 10 |
| `role` | String | enum `patient` / `doctor`, default `patient` |
| `doctorId` | ObjectId → Doctor | only set for doctor accounts |

`toJSON()` returns `{ id, name, email, role, doctorId }`, so a hash can never reach a response.

**Doctor** — `doctors`

| Field | Type | Rules |
|---|---|---|
| `name` | String | required, trimmed, max 80 |
| `specialization` | String | required, enum of 5 hospital departments |
| `consultationFee` | Number | required, min 0, max 100000 |
| `isAvailable` | Boolean | default `true` |

**Appointment** — `appointments`

| Field | Type | Rules |
|---|---|---|
| `appointmentNo` | String | required, unique, `^MS[0-9]{10,}$` |
| `patientId` | ObjectId → User | required |
| `doctorId` | ObjectId → Doctor | required |
| `date` | Date | required (stored at UTC midnight) |
| `timeSlot` | String | required, enum of the 8 hospital slots |
| `visitType` | String | required, enum `in-person` / `video` |
| `status` | String | enum `booked` / `checked-in` / `in-consultation` / `completed` / `cancelled`, default `booked` |
| `fee` | Number | required, min 0, always computed on the server |

Indexes confirmed in MongoDB (`npm run verify:schemas` prints them):

| Collection | Index | Purpose |
|---|---|---|
| `users` | `{ email: 1 }` unique | one account per email |
| `doctors` | `{ isAvailable: 1, name: 1 }` | directory listing |
| `appointments` | `{ appointmentNo: 1 }` unique | appointment numbers |
| `appointments` | `{ doctorId: 1, date: 1, timeSlot: 1 }` | clash detection for one doctor/day/slot |
| `appointments` | `{ patientId: 1, date: -1 }` | a patient's history, newest first |

Domain rules enforced above the schema layer: a slot already held by the same doctor on the
same day returns **409**; only a `booked` appointment can be cancelled; `status` may only
move forward (`booked → checked-in → in-consultation → completed`); the fee is recalculated
from the doctor record, so a client-supplied `fee` is ignored.

Schema verification: `cd backend && npm run verify:schemas` — 13/13 checks pass (malformed
email, missing name, unknown role, hash never serialised, unknown specialization, negative
fee, off-pattern slot, unknown visit type, unknown status, malformed appointment number,
missing doctor, plus the patient default).

## Routes (frontend)

| Path | Page | Access |
|---|---|---|
| `/` | LoginPage | public |
| `/book` | BookAppointmentPage | any signed-in user (`ProtectedRoute`) |
| `/my-appointments` | MyAppointmentsPage | any signed-in user (`ProtectedRoute`) |
| `/doctor` | DoctorPanel (lazy) | role `doctor` only |

`ProtectedRoute` redirects to `/` when there is no token; `DoctorPanel` redirects to
`/my-appointments` when the token's role is not `doctor`.

## Source layout

```
backend/
  src/server.js                 connect DB, listen, graceful shutdown
  src/app.js                    express app + middleware order
  src/config/{env,db}.js
  src/models/{User,Doctor,Appointment}.js
  src/controllers/{auth,doctor,appointment}Controller.js
  src/middleware/requestLogger.js     global logger (res.on('finish'))
  src/middleware/authGuard.js         401 without a valid Bearer token
  src/middleware/authorize.js         403 for the wrong role
  src/middleware/validateAppointment.js  400 before touching MongoDB
  src/middleware/{notFound,errorHandler}.js
  scripts/{seed.js,db-check.mjs}

frontend/src/
  App.jsx                       route table; DoctorPanel is React.lazy + Suspense
  context/AuthContext.jsx       { user, token, role } + login() + logout()
  components/{NavBar,ProtectedRoute,AppointmentCard}.jsx
  pages/{LoginPage,BookAppointmentPage,MyAppointmentsPage,DoctorPanel}.jsx
  api/client.js                 fetch wrapper -> VITE_API_URL
  constants/booking.js          8 time slots, visit types, statuses
  utils/{fee,format}.js
```

## Fee rule

An in-person consultation is charged the doctor's full `consultationFee`; a video
consultation gets a 10% discount, rounded to the nearest rupee. The rule lives in both
`frontend/src/utils/fee.js` (shown during render) and `backend/src/utils/fee.js` (what is
stored), so the number the patient sees is the number that is saved.

## Lazy loading and bundle sizes

`DoctorPanel` is imported with `React.lazy(() => import('./pages/DoctorPanel.jsx'))` behind
a `<Suspense fallback="Loading doctor tools…">`. The same route was built twice, changing
only that import:

| Build | Main JS bundle | gzip | Separate `DoctorPanel` chunk |
|---|---|---|---|
| Before — static import | 177.92 kB | 57.51 kB | none (inlined in main) |
| After — `React.lazy` + `Suspense` | 178.45 kB | 57.87 kB | 0.77 kB (gzip 0.43 kB) |

The panel is only 0.77 kB, so the main bundle stays about the same (+0.53 kB of lazy /
Suspense glue); the gain is deferral — that chunk is requested only when `/doctor` opens.

## Task coverage

| Task | Delivered |
|---|---|
| 1 — components, routing, state | Pages, `AppointmentCard` (coloured status pill, VIDEO tag, conditional Cancel), `AuthContext`, `ProtectedRoute`, `NavBar` with `Link`, controlled booking form with render-derived fee |
| 2 — API, lazy loading, evidence | `GET /appointments/my` with token + loading/error states, 401 → logout, combined status/type filters, `PATCH /:id/cancel` updating state from the response, lazy `DoctorPanel`, bundle table above |
| 3 — Express API | 9 endpoints above (including public `POST /auth/register`), JWT (1h, id + role), bcrypt, the four middleware files, 404 + global error handler, status codes 200/201/400/401/403/404/409 |
| 4 — MongoDB schemas | User / Doctor / Appointment with `timestamps`, required / unique / enum / min-max / match validation, 5 indexes verified in the database, 3 seeded doctors (one unavailable), relational refs with `populate`, seeded patients and appointments |
| 5 — cache, events, scaling | pending |
