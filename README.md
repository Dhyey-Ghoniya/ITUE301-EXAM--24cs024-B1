# MediSlot – Clinic Appointment Booking System

**Subject:** ITUE301 – Advanced Web Development Frameworks (Practical Examination – Set B)  
**Student ID:** 24CS024  
**Batch:** B1  

## 1. Project Introduction

MediSlot is a full-stack Clinic Appointment Booking System built with the MERN stack. Patients can register, log in, browse doctors with live fee calculation (in-person vs. 20% discounted video consultations), book time slots, filter and cancel appointments, while doctors can manage doctor availability and progress appointment statuses through a lazy-loaded Doctor Panel.

## 2. Technology Stack

- **Frontend:** React.js (v19), Vite, React Router DOM
- **Backend:** Node.js, Express.js
- **Database:** MongoDB with Mongoose
- **Authentication:** JSON Web Tokens (`jsonwebtoken`) and `bcryptjs`
- **Caching:** `node-cache`
- **Background Processing:** Node.js `EventEmitter`

## 3. Project Folder Structure

```text
ITUE301-EXAM--24cs024-B1/
├── frontend/
│   ├── src/
│   │   ├── components/
│   │   │   ├── AppointmentCard.jsx
│   │   │   ├── Icons.jsx
│   │   │   ├── NavBar.jsx
│   │   │   ├── ProtectedRoute.jsx
│   │   │   └── Toast.jsx
│   │   ├── pages/
│   │   │   ├── LoginPage.jsx
│   │   │   ├── BookAppointmentPage.jsx
│   │   │   ├── MyAppointmentsPage.jsx
│   │   │   └── DoctorPanel.jsx
│   │   ├── context/
│   │   │   └── AuthContext.jsx
│   │   ├── App.jsx
│   │   ├── index.css
│   │   └── main.jsx
│   ├── .env.example
│   └── package.json
├── backend/
│   ├── config/
│   │   ├── cache.js
│   │   └── db.js
│   ├── controllers/
│   │   ├── appointmentController.js
│   │   ├── authController.js
│   │   └── doctorController.js
│   ├── events/
│   │   └── appointmentEvents.js
│   ├── listeners/
│   │   └── reminderListener.js
│   ├── middleware/
│   │   ├── authGuard.js
│   │   ├── authorize.js
│   │   ├── errorHandler.js
│   │   ├── requestLogger.js
│   │   └── validateAppointment.js
│   ├── models/
│   │   ├── Appointment.js
│   │   ├── Doctor.js
│   │   └── User.js
│   ├── routes/
│   │   ├── appointmentRoutes.js
│   │   ├── authRoutes.js
│   │   └── doctorRoutes.js
│   ├── seed/
│   │   └── seedDoctors.js
│   ├── .env.example
│   ├── package.json
│   └── server.js
├── .gitignore
└── README.md
```

## 4. Frontend Installation and Startup

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

To build for production:

```bash
npm run build
```

## 5. Backend Installation and Startup

```bash
cd backend
npm install
cp .env.example .env
```

Start the server using either:

```bash
node server.js
```

or:

```bash
npm start
```

## 6. MongoDB Configuration

Ensure MongoDB is running locally (default `mongodb://127.0.0.1:27017/medislot`) or provide a MongoDB Atlas connection string in `backend/.env`.

Three collections are used: `users`, `doctors`, and `appointments`, with `timestamps: true` on all schemas and indexes `{ doctorId: 1, date: 1, timeSlot: 1 }` (unique partial index for active non-cancelled slots) and `{ patientId: 1, date: -1 }`.

## 7. Environment Variables

### Backend (`backend/.env`)

```env
MONGO_URI=mongodb://127.0.0.1:27017/medislot
JWT_SECRET=your_jwt_secret_key_here
PORT=5000
```

### Frontend (`frontend/.env`)

```env
VITE_API_URL=http://localhost:5000
```

## 8. Database Seeding Instructions

Run the seed script from `backend/` to populate 4 doctors (including 1 unavailable doctor) and 4 doctor login accounts:

- `aarav@medislot.com` / `Aarav@123` (Dr. Aarav Mehta)
- `priya@medislot.com` / `Priya@123` (Dr. Priya Sharma)
- `rohan@medislot.com` / `Rohan@123` (Dr. Rohan Patel)
- `sneha@medislot.com` / `Sneha@123` (Dr. Sneha Verma)

```bash
cd backend
npm run seed
```

## 9. API Endpoints

| Method | Endpoint | Access | Description |
|---|---|---|---|
| `POST` | `/api/v1/auth/register` | Public | Register a new patient account |
| `POST` | `/api/v1/auth/login` | Public | Authenticate user and return 1h JWT |
| `GET` | `/api/v1/doctors` | Public | Fetch all doctors (cached 60s via `node-cache`) |
| `PATCH` | `/api/v1/doctors/:id` | Doctor / Admin | Update doctor details/availability and invalidate cache |
| `POST` | `/api/v1/appointments` | Authenticated | Book an appointment atomically and emit reminder event |
| `GET` | `/api/v1/appointments/my` | Authenticated | Fetch logged-in patient's appointments (newest first) |
| `GET` | `/api/v1/appointments/doctor` | Doctor | Fetch logged-in doctor's patient appointments |
| `PATCH` | `/api/v1/appointments/:id/cancel` | Authenticated (Owner) | Cancel a `booked` appointment and free the slot |
| `PATCH` | `/api/v1/appointments/:id/status` | Doctor / Admin | Advance status (`booked` → `checked-in` → `in-consultation` → `completed`) |

## 10. Richardson Maturity Model Level

This API reaches **Richardson Maturity Model Level 2** because it models domain entities as distinct resource URIs (`/api/v1/doctors`, `/api/v1/appointments`) and uses proper HTTP verbs (`GET`, `POST`, `PATCH`) with semantic HTTP status codes (`200`, `201`, `400`, `401`, `403`, `404`, `409`). It does not implement Level 3 HATEOAS hypermedia links in response payloads.

## 11. Before/After Bundle-Size Comparison (Lazy Loading)

| Build Stage | Main JS Bundle | DoctorPanel Chunk | Total JS |
|---|---|---|---|
| Before `React.lazy()` | `308.09 kB` (`gzip: 93.52 kB`) | Bundled into main | `308.09 kB` |
| After `React.lazy()` + `Suspense` | `302.14 kB` (`gzip: 92.82 kB`) | `13.00 kB` (`gzip: 3.91 kB`) | `315.14 kB` |

### Capturing Lazy-Loading Evidence

1. **Build output:** Run `cd frontend && npm run build` and capture the terminal output showing `dist/assets/DoctorPanel-*.js` emitted as a separate chunk.
2. **Slow 3G Network tab:** Run `npm run preview`, open Chrome DevTools → **Network** tab, set throttling to **Slow 3G**, and load `/` and `/my-appointments` (verify `DoctorPanel-*.js` is not downloaded).
3. **On-demand loading:** Navigate to `/doctor` as a logged-in doctor and capture the Network tab showing `DoctorPanel-*.js` fetched only when `/doctor` is opened, while `"Loading doctor tools..."` renders during the load.

## 12. Cache Response-Time Measurement (`GET /api/v1/doctors`)

Measured using `requestLogger` server response times against local MongoDB:

| Request | Response Time |
|---|---|
| MISS 1 | `11.57 ms` |
| MISS 2 | `3.98 ms` |
| MISS 3 | `5.68 ms` |
| **Average MISS** | **`7.08 ms`** |
| HIT 1 | `2.51 ms` |
| HIT 2 | `1.65 ms` |
| HIT 3 | `1.21 ms` |
| **Average HIT** | **`1.79 ms`** |

Cache hits are roughly 4x faster than cache misses because `node-cache` serves the doctor list directly from process RAM instead of executing a MongoDB query and network round-trip.

## 13. Scaling Analysis

Running three backend instances with in-process `node-cache` causes cache inconsistency because invalidating `doctors:all` on one instance leaves stale data on the other two until their 60-second TTL expires. Similarly, an in-process `EventEmitter` only triggers listeners inside the instance that handled the `POST` request and loses pending 2-second reminders if that instance restarts. Simultaneous booking conflicts across instances are still prevented by MongoDB's partial unique index on `{ doctorId: 1, date: 1, timeSlot: 1 }`, which enforces atomic uniqueness at the database layer. For horizontal scaling, replace `node-cache` with a shared Redis cache and replace `EventEmitter` with a durable message broker/queue (such as BullMQ with Redis or RabbitMQ), keeping all Express instances stateless with JWT authentication.

## 14. Testing Instructions

1. Start MongoDB and seed the database (`cd backend && npm run seed`).
2. Start the backend (`cd backend && npm start`) and frontend (`cd frontend && npm run dev`).
3. Register a patient at `/`, log in, and book an appointment at `/book` (verify dynamic fee calculation: 100% for `in-person`, 80% rounded for `video`).
4. Verify `/my-appointments` displays cards with `DD/MM/YYYY` dates, status badges, `VIDEO` tags, working combined Status + Visit Type filters, and single-card state updates on cancellation.
5. Test double-booking the same doctor, date, and time slot via Postman or concurrent requests to confirm `409 Conflict`, and verify server logs print `[POST] [/api/v1/appointments] [201]` before `[REMINDER] done`.
6. Log in with one of the seeded doctor accounts (e.g. `aarav@medislot.com` / `Aarav@123`), visit `/doctor`, toggle doctor availability (verifying `X-Cache: MISS` after invalidation), and advance an appointment status (`booked` → `checked-in` → `in-consultation` → `completed`).
