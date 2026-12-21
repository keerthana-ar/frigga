# SlotSync — Campus Resource Booking (MERN)

SlotSync is a full-stack campus resource booking application built with the MERN stack (**MongoDB, Express.js, React.js, Node.js**). It solves the common problem of double-booking shared labs, seminar halls, and rooms by validating time slots on both the client and server, rejecting overlapping active bookings with HTTP `409 Conflict`, and preventing accidental deletion of resources that still have active bookings.

---

## Features

- **Resource Management** (`/resources`)
  - View campus resources (`lab`, `hall`, `room`) as cards showing name, type badge, capacity, and location.
  - Add new resources and edit existing ones using a shared validated form.
  - Delete resources — blocked by the server (`409`) if the resource has active bookings, with the exact error displayed in the UI.
- **Bookings Directory** (`/bookings`)
  - View all bookings in a clean table with populated resource names, booked-by, date (`YYYY-MM-DD`), time range (`HH:mm – HH:mm`), and status badge (`active` / `cancelled`).
  - Filter bookings by **resource** and **date** via query parameters (`?resource=&date=`), with a **Clear Filters** button.
  - Cancel active bookings (`PUT /api/bookings/:id/cancel`); cancelled rows are muted and the button is disabled.
- **Create Booking & Clash Detection** (`/bookings/new`)
  - Client-side validation: all fields required, no past date, end time strictly after start time.
  - Server-side validation (`400`) and overlap check (`409 Conflict`) displaying the conflicting booking's title and time range.
  - Back-to-back bookings (e.g., `09:00–10:00` and `10:00–11:00`) are allowed.
  - Cancelled bookings free up their time slot so it can be booked again.
- **UX & Error Handling**
  - Clear loading, empty, success, and error states across every page with retry actions on load failures.
  - Central Express error handler returning consistent JSON errors (`{ "error": "..." }`).

---

## Tech Stack & Architecture

- **Backend (`server/`)**: Node.js, Express 4, Mongoose 8, MongoDB (Atlas or local), `express-validator`, `dotenv`, Jest + Supertest + `mongodb-memory-server`
- **Frontend (`client/`)**: React 18 (plain JavaScript), Vite 5, React Router (`BrowserRouter`), Axios, single plain CSS stylesheet (no UI libraries)

### Project Structure

```text
frigga/
├── .gitignore
├── README.md
├── .code0/
│   └── tasks/6b29072e9fdaa47ee653edee.md   # Phase 1 plan created with Code0
├── server/
│   ├── config/db.js                        # MongoDB connection via MONGODB_URI
│   ├── middleware/
│   │   ├── cors.js                         # CORS headers & OPTIONS preflight
│   │   ├── errorHandler.js                 # Central JSON error handler
│   │   └── expressValidator.js             # Route validation result middleware
│   ├── models/
│   │   ├── Resource.model.js               # Resource schema (lab | hall | room)
│   │   └── Booking.model.js                # Booking schema + overlaps/findOverlapping
│   ├── routes/
│   │   ├── resourceRoutes.js               # /api/resources CRUD + delete protection
│   │   └── bookingRoutes.js                # /api/bookings CRUD, filters, clash check, cancel
│   ├── tests/api.test.js                   # Jest + Supertest integration tests
│   ├── app.js                              # Express app setup (exported for tests)
│   ├── server.js                           # Loads .env, connects DB, starts HTTP server
│   ├── .env.example
│   └── package.json
└── client/
    ├── src/
    │   ├── services/api.js                 # Axios instance, API helpers, getErrorMessage
    │   ├── components/
    │   │   ├── Navbar.jsx
    │   │   ├── ResourceCard.jsx
    │   │   ├── ResourceForm.jsx
    │   │   └── StatusBadge.jsx
    │   ├── pages/
    │   │   ├── ResourcesPage.jsx
    │   │   ├── BookingsPage.jsx
    │   │   └── NewBookingPage.jsx
    │   ├── styles.css                      # Single plain CSS file
    │   ├── App.jsx                         # Route definitions
    │   └── main.jsx                        # BrowserRouter + CSS entry
    ├── .env.example
    └── package.json
```

### API Endpoints

| Method | Endpoint | Description | Key Status Codes |
| ------ | -------- | ----------- | ---------------- |
| `GET` | `/api/resources` | List all resources sorted by name | `200` |
| `GET` | `/api/resources/:id` | Get one resource | `200`, `400`, `404` |
| `POST` | `/api/resources` | Create a resource | `201`, `400` |
| `PUT` | `/api/resources/:id` | Update a resource | `200`, `400`, `404` |
| `DELETE` | `/api/resources/:id` | Delete resource (blocked if active bookings exist) | `200`, `404`, `409` |
| `GET` | `/api/bookings` | List bookings (supports `?resource=&date=`) | `200`, `400` |
| `GET` | `/api/bookings/:id` | Get one booking | `200`, `400`, `404` |
| `POST` | `/api/bookings` | Create booking with time & clash checks | `201`, `400`, `404`, `409` |
| `PUT` | `/api/bookings/:id` | Update active booking (excludes itself from clash check) | `200`, `400`, `404`, `409` |
| `PUT` | `/api/bookings/:id/cancel` | Cancel an active booking | `200`, `400`, `404` |

All error responses use `{ "error": "<message>" }`. Dates use `"YYYY-MM-DD"` strings and times use 24-hour `"HH:mm"` strings.

---

## Installation & Running Locally

### Prerequisites
- Node.js 18+ and npm
- MongoDB (local instance **or** a free MongoDB Atlas cluster)

### 1. Backend (`server/`)

```bash
cd server
npm install --ignore-scripts
cp .env.example .env    # On Windows PowerShell: Copy-Item .env.example .env
```

Edit `server/.env`:
```env
PORT=5000
MONGODB_URI=mongodb://localhost:27017/slotsync
```

> **Windows / MongoDB Atlas DNS note:** If a `mongodb+srv://` URI fails with `querySrv ECONNREFUSED`, toggle **Legacy URI String** in Atlas (**Connect → Drivers → Node.js**) to use the standard `mongodb://...` connection string listing the shard hosts, with `/slotsync` added before `?`.

Start the backend:
```bash
npm start
# or for auto-reload if nodemon is installed: npm run dev
```
Expected output:
```text
MongoDB connected
Server running on port 5000
```

### 2. Frontend (`client/`)

In a second terminal:
```bash
cd client
npm install
cp .env.example .env    # On Windows PowerShell: Copy-Item .env.example .env
```

Verify `client/.env`:
```env
VITE_API_URL=http://localhost:5000
```

Start the frontend:
```bash
npm run dev
```
Open `http://localhost:5173`.

To create a production build:
```bash
npm run build
```

---

## Screenshots / Demonstration

### Resources page (cards + add/edit form)
![Resources page](docs/screenshots/resources.png)

### New Booking page (HTTP 409 clash alert)
![HTTP 409 Booking Conflict alert](docs/screenshots/clash-409.png)

### Bookings table (filters, active & cancelled badges)
![Bookings table](docs/screenshots/bookings.png)

### Backend Jest + Supertest run
![Backend test results](docs/screenshots/tests.png)

---

## Testing & Known Limitations

### Automated Backend Tests (`server/tests/api.test.js`)
Run the Jest + Supertest suite covering resource CRUD, validation (`400`), delete protection (`409`), booking clash detection (`409`), back-to-back slots, cancel & rebook, double-cancel (`400`), query filters, self-update, malformed JSON (`400`), and unknown routes (`404`):

```bash
cd server
npm test
```

> By default `api.test.js` uses `mongodb-memory-server`, which downloads MongoDB `6.0.14` (~509 MB) on the first run (`beforeAll` timeout is set to 5 minutes). To run immediately against a **separate** test database instead:
> ```powershell
> $env:TEST_MONGODB_URI="mongodb://<your-uri-using-slotsync_test>"
> npm test
> ```
> Never point `TEST_MONGODB_URI` at your development database because `afterEach` clears `bookings` and `resources`.

### Verification Done
- Backend Jest + Supertest suite: **1/1 suite, 9/9 tests passed** in `4.463 s` (see screenshot above).
- Frontend production bundle verified via `npm --prefix client run build` (0 errors).
- Backend connected live to MongoDB Atlas (`MongoDB connected`).
- Manual end-to-end UI flows verified (resource cards, HTTP `409` clash alert, bookings filters & cancel).

### Known Limitations
- **No authentication / user roles:** `bookedBy` is entered as plain text; any user can manage resources or cancel bookings.
- **No booking edit UI:** the backend supports `PUT /api/bookings/:id`, while the frontend currently exposes create, filter, and cancel.
- **Single-timezone date comparison:** `"no past date"` uses local `YYYY-MM-DD` strings rather than UTC/timezone-aware timestamps, and does not block an earlier time slot on the current day.
- **No pagination:** `GET /api/resources` and `GET /api/bookings` return full arrays suitable for small campus datasets.
- **Dependency notes:** `npm install --ignore-scripts` is recommended in `server/` if `mongodb-memory-server`'s postinstall binary download stalls; `npm audit` reports upstream transitive warnings from the pinned starter dependencies.

---

## Code0 Usage Experience

I used the **Code0 VS Code extension (`frigga.code0`)** to plan and scaffold Phase 1 of the backend (recorded in `.code0/tasks/6b29072e9fdaa47ee653edee.md` and commit `4eb1a95`, co-authored with `Code-Zero`). After hitting the Code0 credit limit following that scaffold, I independently audited the generated code, fixed bugs, implemented the missing routes, built the React frontend, and wrote tests.

1. **Phase 1 Task Planning & Architecture** (`.code0/tasks/6b29072e9fdaa47ee653edee.md`, commit `4eb1a95`)
   - *How Code0 helped:* Broke the backend work into four clear phases (folder/config/middleware scaffold, Mongoose schemas & indexes, clash detection + routes, Jest + Supertest tests) and proposed a clean separation between `app.js` and `server.js` for testability.
   - *What I independently verified:* Confirmed that separating `app.js` from `server.js` allowed Supertest to import the Express app cleanly without binding a port.
   - *Final outcome:* Kept the exact folder layout and task breakdown for the rest of implementation.

2. **Express App & Database Bootstrap** (`server/app.js`, `server/server.js`, `server/config/db.js`, `server/package.json`)
   - *How Code0 helped:* Generated the starter `package.json`, MongoDB connection helper (`serverSelectionTimeoutMS: 5000`), startup sequence in `server.js`, and Express middleware wiring in `app.js`.
   - *What I independently verified:* Found three issues on review: (a) `dotenv` was installed but never loaded in `server.js`, (b) `app.js` invoked `cors()` and `expressValidator()` as factories even though both exported middleware functions directly (causing startup errors), and (c) route mounts were commented out with an empty `server/routes/` directory.
   - *Final outcome:* Added `require('dotenv').config()`, fixed `app.use(cors)`, removed the broken global validator call, mounted `/api/resources` and `/api/bookings`, and added a JSON `404` handler.

3. **Middleware Design** (`server/middleware/cors.js`, `server/middleware/errorHandler.js`, `server/middleware/expressValidator.js`)
   - *How Code0 helped:* Scaffolded central error handling mapping Mongoose `ValidationError`/`CastError` to `400` with a uniform `{ error }` shape, plus CORS headers for local Vite development.
   - *What I independently verified:* `expressValidator.js` imported `validationResult` without using it and rejected every request without a JSON body (breaking `GET`, `DELETE`, `OPTIONS`, and `PUT /:id/cancel` with `400`); `cors.js` had an unused import; `errorHandler.js` did not catch malformed JSON (`SyntaxError`).
   - *Final outcome:* Reworked `expressValidator.js` into a reusable `handleValidation` route middleware using `validationResult(req)`, cleaned up `cors.js`, and added malformed-JSON `400` handling in `errorHandler.js`.

4. **Mongoose Schemas & Clash Detection Logic** (`server/models/Resource.model.js`, `server/models/Booking.model.js`)
   - *How Code0 helped:* Defined clean `Resource` and `Booking` schemas with enums (`lab|hall|room`, `active|cancelled`), compound indexes (`{ resource, date }`, `{ resource, status }`), and `toMinutes()` / `overlaps()` helpers.
   - *What I independently verified:* `BookingSchema.statics.findOverlapping()` queried all active bookings for the resource and date but **never called `overlaps()`** to filter them, so even non-overlapping slots would be treated as clashes. In addition, the `HH:mm` regex matched invalid times like `99:99`.
   - *Final outcome:* Tightened the time regex to `/^([01]\d|2[0-3]):[0-5]\d$/`, updated `findOverlapping()` to filter with `overlaps()`, exported `Booking.toMinutes` and `Booking.overlaps`, and verified back-to-back, partial, contained, and separate time-slot cases.

*Note on credit limit:* Code0 reached its credit limit after commit `4eb1a95`, before implementing the routes, frontend, and test suite. Those remaining components (`server/routes/`, `server/tests/api.test.js`, `client/`, and this README) were completed and verified manually afterward.
