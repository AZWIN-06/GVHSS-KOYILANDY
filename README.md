# GVHSS Koyilandy Website & School Management Portal

Full-stack Node.js + Express + MongoDB (Mongoose) + EJS server-rendered school website and portal with **Admin**, **Faculty**, and **Student** portals.

## Features

- **Public Website:** Homepage with dynamic achievement/general carousel, published event cards, school stats, about page, and event details.
- **Authentication & Security:**
  - `express-session` + `connect-mongo` persistent sessions (HTTP-only, `SameSite=Lax`, session regeneration on login)
  - `bcrypt` password hashing (12 salt rounds)
  - Role-based access control (`admin`, `faculty`, `student`) + class-teacher guard for attendance
  - Unified Forgot Password / Set Password flow with SHA-256 hashed tokens and 30-minute expiry (`nodemailer`, console-logged in dev when SMTP isn't configured)
  - `helmet`, `express-rate-limit` on login/reset, CSRF token verification (including multipart upload forms), `express-validator` on inputs
- **Admin Portal (`/admin`):**
  - Dashboard with live counts, pending change requests, upcoming events
  - Full CRUD for **Students**, **Faculty**, **Classes**, **Events**, **Slides** (with image uploads via `multer` into `public/uploads/`)
  - Auto-creates linked `User` login and emails set-password invite when adding a student or faculty member (plus resend reset link)
  - **Change Request Queue:** review, approve (automatically applies update to Student/Faculty record and syncs login email if changed), or reject with remarks
  - **Timetable Builder:** weekly period grid per faculty with automatic class clash detection
- **Faculty Portal (`/faculty`):**
  - Dashboard with today's schedule and class teacher summary
  - Read-only profile + profile correction request flow
  - Read-only weekly timetable grid
  - **Attendance Marking** (`/faculty/attendance/:classId`, class teacher only) with bulk Mark All Present/Absent, date switching, editing, and history
- **Student Portal (`/student`):**
  - Dashboard with attendance percentage, class teacher info, requests, and upcoming events
  - Read-only profile + profile correction request flow
  - Attendance log with date-range filter, present/absent/late counts, and percentage bar

## Getting Started

### 1. Prerequisites
- Node.js >= 18
- MongoDB (local or MongoDB Atlas)

### 2. Install Dependencies
```bash
npm install
```

### 3. Configure Environment
Copy `.env.example` to `.env` (already created for local development) and update values:
```bash
cp .env.example .env
```
Key variables:
- `PORT` (default `3000`)
- `APP_URL` (used in password reset emails, e.g. `http://localhost:3000`)
- `MONGO_URI` (e.g. `mongodb://127.0.0.1:27017/gvhss_koyilandy`)
- `SESSION_SECRET` (use a long random string in production)
- `MAIL_HOST`, `MAIL_PORT`, `MAIL_SECURE`, `MAIL_USER`, `MAIL_PASS`, `MAIL_FROM` (leave blank during dev to print emails and reset URLs to the console)

### 4. Seed Admin Account (and optional demo data)
```bash
npm run seed:admin
# Optional sample classes, faculty, students, timetable, attendance, and events:
npm run seed:demo
```

### 5. Run the Server
```bash
npm run dev   # development with nodemon
npm start     # production
```
Visit `http://localhost:3000`.

## Folder Structure
```
app.js, server.js, package.json, .env, .env.example
config/       db.js, mail.js
models/       User, Student, Faculty, ClassRoom, Attendance, Timetable, ChangeRequest, Event, Slide
middleware/   auth, role, classTeacher, csrf, upload, error
services/     password.service, user.service, attendance.service
utils/        constants, validators, helpers
routes/       index, auth, admin, faculty, student
controllers/  auth, admin/*, faculty/*, student/*
views/        layouts, partials, public, auth, admin, faculty, student, errors
public/       css, js, uploads/{events,slides,photos}
seeds/        seedAdmin.js, seedDemo.js
```

## Notes for Production
- Set `NODE_ENV=production` behind HTTPS so session cookies use `secure: true`.
- Set a strong random `SESSION_SECRET`.
- Configure real SMTP credentials for password setup/reset emails.
- Back up MongoDB and `public/uploads/` (or move uploads to S3/Cloudinary if deploying on an ephemeral filesystem).
