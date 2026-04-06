# 🏛️ CivicPulse — Municipal Complaint Management System

A clean full-stack app built with **React + Express + SQLite**.

## Tech Stack

| Layer    | Technology              |
|----------|-------------------------|
| Frontend | React 18, Tailwind CSS  |
| Backend  | Node.js, Express        |
| Database | SQLite (better-sqlite3) |
| Auth     | JWT + bcrypt            |
| Email    | Nodemailer (optional)   |

## Project Structure

```
civicpulse/
├── server/
│   ├── index.js      ← Express server entry point
│   ├── routes.js     ← All API routes (auth, complaints, violations, users)
│   ├── db.js         ← SQLite schema + seed data
│   └── middleware.js ← JWT auth middleware
│
└── client/
    └── src/
        ├── App.jsx           ← Root component + page routing
        ├── AuthContext.js    ← Global user state
        ├── api/index.js      ← All API calls in one place
        ├── components/
        │   ├── UI.jsx        ← Buttons, cards, modals, toasts
        │   └── Layout.jsx    ← Sidebar + page wrapper
        └── pages/
            ├── Auth.jsx      ← Register, Login, Forgot Password
            ├── Citizen.jsx   ← Dashboard, Complaints, Violations, Points
            └── Admin.jsx     ← Admin dashboard, manage complaints/violations
```

## Setup

### 1. Install dependencies

```bash
# Backend
cd server && npm install

# Frontend
cd ../client && npm install
```

### 2. Start the backend

```bash
cd server && node index.js
# Runs on http://localhost:4000
```

### 3. Start the frontend

```bash
cd client && npm start
# Runs on http://localhost:3000
# Proxies API calls to :4000 automatically
```

## Demo Accounts

| Role    | Email               | Password |
|---------|---------------------|----------|
| Citizen | citizen@demo.com    | demo123  |
| Admin   | admin@demo.com      | admin123 |

## Environment Variables (optional)

Create `server/.env`:

```
PORT=4000
JWT_SECRET=your_secret_here

# Real OTP emails (Gmail)
EMAIL_USER=you@gmail.com
EMAIL_PASS=your_app_password
```

> Without EMAIL_USER, OTPs appear in the UI (dev mode).

## Admin Code for Registration

To register as admin, enter: **`CIVIC@ADMIN`** in the Admin Code field.

## API Endpoints

### Auth
- `POST /api/auth/register` — Register
- `POST /api/auth/login`    — Login
- `POST /api/auth/logout`   — Logout
- `GET  /api/auth/me`       — Get current user
- `POST /api/auth/forgot`   — Request OTP
- `POST /api/auth/reset`    — Reset password with OTP

### Complaints
- `POST  /api/complaints`       — Submit (citizen)
- `GET   /api/complaints/mine`  — My complaints (citizen)
- `GET   /api/complaints/:id`   — Full detail + timeline
- `GET   /api/complaints`       — All (admin)
- `PATCH /api/complaints/:id`   — Update status (admin)
- `GET   /api/complaints/stats` — Dashboard stats (admin)

### Violations
- `POST  /api/violations`                    — Submit report (citizen)
- `GET   /api/violations/mine`               — My reports + points
- `GET   /api/violations/leaderboard`        — Top contributors
- `GET   /api/violations`                    — All (admin)
- `PATCH /api/violations/:id/review`         — Approve/Reject (admin)
- `PATCH /api/violations/:id/cancel-points`  — Cancel points (admin)
- `PATCH /api/violations/:id/add-points`     — Add extra points (admin)

### Users
- `GET /api/users` — All citizens (admin)
