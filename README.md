# PetParadise — Adoption, Care & Supply Studio

A full-stack pet shelter management, adoption matching, supply store, and interactive appointment scheduling web application built with **Angular** (standalone components + Signals) and a **Spring Boot** REST API.

## Live Links
- **Frontend (Vercel):** *(Add your Vercel URL here once deployed, e.g. `https://vercel.app`)*
- **Backend API (Render):** `https://onrender.com`
- **API Swagger Docs:** `https://onrender.com`

> **Note on Cold Starts:** The backend runs on Render's free tier and sleeps after 15 minutes of inactivity. The first login or data request may take 30–50 seconds while the server wakes up.

## Demo Accounts

| Role | Email | Password | Permissions |
| :--- | :--- | :--- | :--- |
| **Shelter Staff (`STAFF`)** | `staff@petparadise.com` | `staff123` | View & reschedule all appointments, manage supply stock, view `/analytics` & audit logs |
| **Adopter (`ADOPTER`)** | `marko@example.com` | `marko123` | View & reschedule own appointments, adopt available pets, run pet matcher, place store orders |

## Key Features
- **JWT Authentication & Role-Based Route Guards:** Login/registration with persistent `localStorage` session state via Angular Signals, `authInterceptor` (`Bearer` token + `401`/`403` handling), `authGuard`, and `staffGuard`.
- **Interactive Appointment Calendar (`/calendar`):**
  - Switch between **Week view** and **Day view**.
  - **Drag-and-drop** and **keyboard-accessible rescheduling** (Arrow keys + quick-shift controls).
  - Client-side and server-side overlap validation (`VET` = 45 min, `GROOMING` = 90 min).
  - **Optimistic UI updates** with automatic rollback on `409 Conflict` and per-appointment move versioning for rapid consecutive moves.
- **Animal Directory & Adoption (`/animals`, `/animals/:id`):** Filterable shelter directory, pet detail view, and one-click adoption flow for adopters.
- **Staff Analytics & Audit Trail (`/analytics`):** Role-protected operational view displaying adoptions by breed and recent system audit events.

## Local Development Setup
1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Verify API URL:**
   Confirm `src/environments/environment.development.ts` points to `https://onrender.com` (or `http://localhost:8080` if running Spring Boot locally).
3. **Run the development server:**
   ```bash
   ng serve -o
   ```
   Open `http://localhost:4200/` in your browser.
4. **Run unit tests:**
   ```bash
   ng test
   ```

## Engineering Process & Documentation
- **`AGENTS.md`:** Project-specific AI coding instructions, API contract rules, Signal state patterns, and incremental workflow guardrails.
- **`DEVLOG.md`:** Chronological development log documenting architectural decisions, bugs resolved, and milestone progress.