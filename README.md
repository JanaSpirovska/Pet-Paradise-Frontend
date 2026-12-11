# PetParadise — Adoption, Care & Supply Studio

A full-stack pet shelter management, lifestyle adoption matching, supply store, and interactive appointment scheduling web application built with **Angular** (standalone components + Signals) and a **Spring Boot** REST API.

---

## Live Deployment Links
- **Frontend Web App (Vercel):** https://pet-paradise-frontend-2osh7odsd-jana-spirovska.vercel.app/
- **Backend REST API (Render):** https://pet-paradise-api-x59z.onrender.com
- **Interactive Swagger API Docs:** https://onrender.com
- **Backend Repository:** https://github.com/JanaSpirovska/Pet-Paradise.git

> **Note on Cloud Cold Starts:** The Spring Boot backend runs on Render's free tier and spins down after 15 minutes of inactivity. The initial login or API request may take **30–50 seconds** while the server wakes up; subsequent requests respond immediately.

---

## Demo Accounts

Use the built-in quick-fill buttons on `/login` or sign in with either seeded account:

| Role | Email | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Shelter Staff (`STAFF`)** | `staff@petparadise.com` | `staff123` | View, book, reschedule, and cancel **all** shelter appointments; register new pets; add products & adjust inventory stock; access `/analytics` & system audit logs |
| **Adopter (`ADOPTER`)** | `marko@example.com` | `marko123` | View, book, reschedule, and cancel **own** appointments; browse & adopt available pets; run the Lifestyle Pet Matcher; shop the supply store & track orders |

---

## Architecture & Key Features

### 1. Authentication & Role-Based Access Control
- **JWT Session Management (`AuthService`):** Reactive Angular Signals (`signal`, `computed`) backed by `localStorage` persistence across page refreshes.
- **HTTP Interceptor (`authInterceptor`):** Automatically attaches `Authorization: Bearer <token>` to API calls and handles `401 Unauthorized` (session expiry redirect) and `403 Forbidden` alerts.
- **Route Guards (`authGuard` & `staffGuard`):** Protects authenticated routes and blocks `ADOPTER` accounts from accessing `/analytics`.

### 2. Interactive Appointment Calendar (`/calendar`)
- **Week & Day Views:** Toggle between a 5-day workweek grid and a focused single-day schedule.
- **Dual Rescheduling Modes:** Supports HTML5 **drag-and-drop** across time slots as well as full **keyboard navigation** (focus any appointment card and use **Arrow keys** or the accessible `↑` `↓` `→` shift controls).
- **Overlap Validation:** Enforces service durations (`VET` = 45 minutes, `GROOMING` = 90 minutes) with live visual conflict highlighting during drag-over.
- **Optimistic UI & `409 Conflict` Rollback:** Updates appointment slots immediately in Signals state, persists via `PUT /appointments/{id}`, rolls back automatically on `409 Conflict` or server errors, and tracks per-appointment move versions so rapid consecutive moves never overwrite newer state.

### 3. Shelter Directory, Pet Matcher & Supply Store
- **Animal Directory & Parameterized Profile (`/animals`, `/animals/:id`):** Filterable dog/cat catalog, detailed pet profile route, one-click adoption (`PUT /animals/{id}`), and Staff pet registration (`POST /animals/animals`).
- **Lifestyle Pet Matcher (`/matcher`):** Matches adopters with compatible pets based on preferred species, activity level, yard availability, and household children (`POST /api/adoptions/matches`).
- **Supply Store & Order History (`/store`, `/orders`):** Signals-powered shopping cart with stock caps, checkout (`POST /orders?customerId=...`), customer order history (`GET /orders/customer/{id}`), and Staff live stock adjustment (`PUT /products/{id}`).
- **Staff Analytics & Audit Log (`/analytics`):** Role-restricted operational report showing adoptions by breed (`GET /report/adoptions-by-breed`) and recent audit trail entries (`GET /api/audit`).

---

## Local Development & Testing

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Start the local development server:**
   ```bash
   ng serve -o
   ```
   Opens `http://localhost:4200/` connected to the live Render backend (`src/environments/environment.development.ts`).
3. **Run unit tests:**
   ```bash
   ng test --watch=false
   ```
   Runs unit tests in `src/app/features/calendar/calendar-state.service.spec.ts` covering overlap duration rules (`45m` vs. `90m`), optimistic rollback on `409 Conflict`, and rapid consecutive move versioning.

---

## Engineering Process & Documentation
- **`AGENTS.md`:** Project-specific AI coding guidelines, backend API contract rules, Signal state patterns, and incremental workflow guardrails.
- **`DEVLOG.md`:** Chronological engineering log documenting architectural decisions, backend/frontend debugging, and milestone progress.
