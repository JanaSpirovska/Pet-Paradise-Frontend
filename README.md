# PetParadise — Adoption, Care & Supply Studio

A full-stack pet shelter management, lifestyle adoption matching, supply store, and interactive appointment scheduling web application built with **Angular** (standalone components + Signals) and a **Spring Boot** REST API.

---

## Live Deployment Links
- **Frontend Web App (Vercel):** https://pet-paradise-frontend.vercel.app/
- **Backend REST API (Render):** https://pet-paradise-api-x59z.onrender.com
- **Interactive Swagger API Docs:** https://pet-paradise-api-x59z.onrender.com/swagger-ui/index.html
- **Backend Repository:** https://github.com/JanaSpirovska/Pet-Paradise.git

> **Note on Cloud Cold Starts:** The Spring Boot backend runs on Render's free tier and spins down after 15 minutes of inactivity. The initial login or API request may take **30–50 seconds** while the server wakes up; subsequent requests respond immediately.

> **Backend database upgrade:** Before deploying the updated backend to PostgreSQL, run `PetParadise/PetParadise/src/main/resources/db/manual/expand_preferred_species.sql` and `PetParadise/PetParadise/src/main/resources/db/manual/expand_appointment_types.sql` against the database. These scripts remove the old enum check constraints so the new species and `MEET_AND_GREET` appointment type can be stored.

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
- **Dual Rescheduling Modes:** Supports HTML5 **drag-and-drop** across time slots as well as full **keyboard navigation** (focus any appointment card and press **Enter** or **Arrow keys** to preview a slot with live conflict feedback, **Enter** to confirm, **Escape** to cancel, or use the accessible `←` `↑` `↓` `→` shift controls).
- **Overlap Validation:** Enforces service durations (`VET` = 45 minutes, `GROOMING` = 90 minutes) with live visual conflict highlighting during drag-over.
- **Optimistic UI & `409 Conflict` Rollback:** Updates appointment slots immediately in Signals state, persists via `PUT /appointments/{id}`, rolls back automatically on `409 Conflict` or server errors, and tracks per-appointment move versions so rapid consecutive moves never overwrite newer state.

### 3. Shelter Directory, Pet Matcher & Supply Store
- **Animal Directory & Parameterized Profile (`/animals`, `/animals/:id`):** Search and filter pets by name, breed, species, age, energy level, child suitability, and yard needs. Supports dogs, cats, rabbits, hamsters, guinea pigs, chinchillas, parrots, ferrets, hedgehogs, rats, mice, turtles, lizards, snakes, and fish. Staff can register, edit, and remove animals (`POST /animals/animals`, `PUT /animals/{id}`, `DELETE /animals/{id}`). Adopted animals cannot be edited or removed.
- **Lifestyle Pet Matcher (`/matcher`):** Matches adopters with compatible pets based on preferred species, activity level, yard availability, and household children (`POST /api/adoptions/matches`). Preferred-species selection supports all species available in the shelter directory.
- **Meet-and-Greet Bookings:** Adopters can book a 30-minute, animal-specific appointment from an available pet's profile. Bookings appear on the shared appointment calendar and are checked for time conflicts.
- **Pet Care History:** Staff can record vaccinations, checkups, treatments, and medications with optional next-due dates. Care records appear on the pet profile, including overdue reminders.
- **Supply Store & Order History (`/store`, `/orders`):** Signals-powered shopping cart with stock caps, checkout (`POST /orders?customerId=...`), customer order history (`GET /orders/customer/{id}`), Staff product creation (`POST /products/products`), and live stock adjustment (`PUT /products/{id}`). Product API payloads use `productStatus`; the frontend maps this to its local `status` field.
- **Staff Analytics & Audit Log (`/analytics`):** Role-restricted operational report showing adoptions by breed (`GET /report/adoptions-by-breed`) and recent audit trail entries (`GET /api/audit`). Both endpoints return paginated responses; the frontend displays entries from the `content` array.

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
   Runs the calendar state tests in `src/app/core/services/calendar-state.service.spec.ts` (overlap duration rules `45m` vs. `90m`, optimistic rollback on `409 Conflict`, and rapid consecutive move versioning).

---

## AI Tools & Engineering Process

This project was built using an incremental, developer-directed workflow combining **Google Gemini** and **GitHub Copilot (VS Code)**, governed by project-specific rules committed in `AGENTS.md`:

- **Google Gemini:** Used for initial Angular workspace architecture, scaffolding standalone components and Angular Signals services (`AuthService`, `CalendarStateService`, `AnimalService`, `StoreService`, `AnalyticsService`), debugging Spring Boot ↔ Angular REST API contract mismatches (`OrderController` query params and `PUT /animals/{id}` adoption updates), troubleshooting Angular bootstrap/Zone.js configuration (`NG0908`), and drafting unit test suites (`calendar-state.service.spec.ts`).
- **GitHub Copilot (VS Code):** Used for inline TypeScript/SCSS completions, template refactoring, and repetitive form/table markup inside VS Code.
- **Project Instruction File (`AGENTS.md`):** Committed at the repository root to enforce strict TypeScript, Angular Signals state management, role-based access rules (`ADOPTER` vs. `STAFF`), exact backend JSON/endpoint contracts, and small incremental commits.
- **Development Log (`DEVLOG.md`):** Chronological log documenting architectural decisions, bugs encountered and resolved, and milestone progress.