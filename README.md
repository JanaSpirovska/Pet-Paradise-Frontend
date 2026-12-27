# PetParadise — Adoption, Care & Supply Studio

A full-stack pet shelter management, lifestyle adoption matching, supply store, and interactive appointment scheduling web application built with **Angular** (standalone components + Signals) and a **Spring Boot** REST API.

---

## Live Deployment Links
- **Frontend Web App (Vercel):** https://pet-paradise-frontend.vercel.app/
- **Backend REST API (Render):** https://pet-paradise-api-x59z.onrender.com
- **Interactive Swagger API Docs:** https://pet-paradise-api-x59z.onrender.com/swagger-ui/index.html
- **Backend Repository:** https://github.com/JanaSpirovska/Pet-Paradise.git

> **Note on Cloud Cold Starts:** The Spring Boot backend runs on Render's free tier and spins down after 15 minutes of inactivity. The initial login or API request may take **up to 3 minutes** while the server wakes up; subsequent requests respond immediately.

> **Backend database upgrade:** Before deploying the updated backend to PostgreSQL, run `PetParadise/PetParadise/src/main/resources/db/manual/expand_preferred_species.sql` and `PetParadise/PetParadise/src/main/resources/db/manual/expand_appointment_types.sql` against the database. These scripts remove the old enum check constraints so the new species and `MEET_AND_GREET` appointment type can be stored.

> **Backend settings on Render:** `SPRING_DATASOURCE_URL`, `SPRING_DATASOURCE_USERNAME` and `SPRING_DATASOURCE_PASSWORD` connect the PostgreSQL database, which is hosted on Neon. `SPRING_DATASOURCE_HIKARI_MINIMUMIDLE=0` closes unused connections so the free database can go to sleep. `JWT_SECRET` signs the login tokens and must be a private value.

---

## Demo Accounts

Use the built-in quick-fill buttons on `/login` or sign in with either seeded account:

| Role | Email | Password | Capabilities |
| :--- | :--- | :--- | :--- |
| **Shelter Staff (`STAFF`)** | `staff@petparadise.com` | `staff123` | View, book, reschedule, and cancel **all** shelter appointments; register, edit, and remove pets; record pet health care; add products, adjust stock & ship customer orders (`/orders`); access `/analytics` & system audit logs |
| **Adopter (`ADOPTER`)** | `marko@example.com` | `marko123` | View, book, reschedule, and cancel **own** appointments; browse & adopt available pets; book animal meet-and-greets; run the Lifestyle Pet Matcher; shop the supply store & track orders |

---

## Architecture & Key Features

### 1. Authentication & Role-Based Access Control
- **Server-side rules:** The backend also enforces roles: staff-only actions and other customers' accounts, orders and appointments return `403 Forbidden`.
- **JWT Session Management (`AuthService`):** Reactive Angular Signals (`signal`, `computed`) backed by `localStorage` persistence across page refreshes.
- **HTTP Interceptor (`authInterceptor`):** Restricts `Authorization: Bearer <token>` attachment strictly to requests targeting the backend API origin (`environment.apiUrl`), and handles `401 Unauthorized` (session expiry redirect) and `403 Forbidden` alerts.
- **Route Guards (`authGuard` & `staffGuard`):** Protects authenticated routes and blocks `ADOPTER` accounts from accessing `/analytics`.

### 2. Interactive Appointment Calendar (`/calendar`)
- **Workday Schedule & Range Navigation:** Automatically opens on the current workday (advancing Saturday/Sunday to Monday via `nextWorkday`), supports **Week view** (five workdays, skipping weekends) and **Day view**, and includes `‹ Prev`, `Today`, and `Next ›` navigation controls.
- **Dual Rescheduling Modes:** Supports HTML5 **drag-and-drop** across time slots as well as full **keyboard navigation** (focus any appointment card and press **Enter** or **Arrow keys** to preview a slot with live conflict feedback, **Enter** to confirm, **Escape** to cancel, or use the accessible `←` `↑` `↓` `→` shift controls).
- **Overlap Validation:** Enforces service durations (`VET` = 45 minutes, `GROOMING` = 90 minutes, `MEET_AND_GREET` = 30 minutes) with live visual conflict highlighting during drag-over and keyboard preview. Slots covered by a longer appointment show "Busy until …", and times that have already passed, or that would run past closing time (17:00), cannot be booked or used as a move target.
- **Optimistic UI & `409 Conflict` Rollback:** Updates appointment slots immediately in Signals state, then persists via `PUT /appointments/{id}`. Each appointment has only one move request in flight; if it is moved again, only the latest move is queued and sent next. A rejected move returns to the last slot the server confirmed, and a failed cancellation restores only that appointment.

### 3. Shelter Directory, Pet Matcher & Supply Store
- **Animal Directory & Parameterized Profile (`/animals`, `/animals/:id`):** Search and filter pets by name, breed, species, age, energy level, child suitability, and yard needs. Supports dogs, cats, rabbits, hamsters, guinea pigs, chinchillas, parrots, ferrets, hedgehogs, rats, mice, turtles, lizards, snakes, and fish. Staff can register, edit, and remove animals (`POST /animals/animals`, `PUT /animals/{id}`, `DELETE /animals/{id}`). Adopted animals cannot be edited or removed.
- **Lifestyle Pet Matcher (`/matcher`):** Matches adopters with compatible pets based on preferred species, activity level, yard availability, and household children (`POST /api/adoptions/matches`). Preferred-species selection supports all species available in the shelter directory.
- **Meet-and-Greet Bookings:** Adopters can book a 30-minute, animal-specific appointment from an available pet's profile. Bookings appear on the shared appointment calendar and are checked for time conflicts.
- **Pet Care History:** Staff can record vaccinations, checkups, treatments, and medications with optional next-due dates. Care records appear on the pet profile, including overdue reminders.
- **Supply Store & Order Management (`/store`, `/orders`):** Signals-powered shopping cart with stock caps, transactional checkout (`POST /orders?customerId=...` with automatic stock deduction), customer order history (`GET /orders/customer/{id}`), Staff product creation (`POST /products/products`), live stock adjustment (`PUT /products/{id}`), and Staff order shipping (`PUT /orders/{id}/ship`). Product API payloads use `productStatus`; the frontend maps this to its local `status` field.
- **Staff Analytics & Audit Log (`/analytics`):** Role-restricted operational report showing adoptions by breed (`GET /report/adoptions-by-breed`) and recent audit trail entries (`GET /api/audit`). Both endpoints return paginated responses; the frontend displays entries from the `content` array, requesting up to 100 breeds and the newest audit entries first. Adopting a pet saves the adoption record that the report counts.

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
   Opens http://localhost:4200/ connected to the live Render backend (`src/environments/environment.development.ts`).

3. **Run unit tests:**
   ```bash
   ng test --watch=false
   ```
   Runs 68 unit tests across 15 test suites (GitHub Actions also runs them, plus the production build, on every push to `main`):
   - `src/app/shared/pet-avatar/pet-avatar.spec.ts` (2 tests: picture per species and the adopted badge)
   - `src/app/app.spec.ts` (1 test: displays and dismisses global access messages outside the login page)
   - `src/app/core/services/calendar-state.service.spec.ts` (18 tests: VET 45m / GROOMING 90m / MEET_AND_GREET 30m overlap rules, closing time, meet-and-greet booking, 409 Conflict rollback, queued rapid moves, double-failure rollback, first-move-succeeds/second-fails rollback, unauthorized move blocking, booking overlap blocking, and failed cancellations)
   - `src/app/features/calendar/appointment-calendar/appointment-calendar.spec.ts` (7 tests: week view, weekend skipping, booking date default, keeping a moved appointment visible, empty message, cleared start date, and switching users)
   - `src/app/features/calendar/booking-form/booking-form.spec.ts` (4 tests: sending a booking, missing date, past times, and closing time)
   - `src/app/features/calendar/calendar-grid/calendar-grid.spec.ts` (8 tests: keyboard move start, preview, confirm and cancel, busy slots, card names, past-time and closing-time blocking, and rejected moves)
   - `src/app/core/guards/auth-guard.spec.ts` (4 tests: authGuard unauthenticated redirect to /login, authenticated pass-through, staffGuard 403 block for ADOPTER, and STAFF pass-through)
   - `src/app/core/services/auth-interceptor.spec.ts` (4 tests: Bearer header attachment on own API, external domain token isolation, 401 logout/redirect, and 403 error alert)
   - `src/app/core/services/animalService.spec.ts` (5 tests: adoption status update, lifestyle matcher request, multi-page getAllAnimals aggregation, createAnimal defaults, and deleteAnimal)
   - `src/app/core/services/store-service.spec.ts` (4 tests: cart stock cap enforcement, out-of-stock/deleted item filtering, cart reset on logout, and ?customerId= checkout with cart reset)
   - `src/app/core/services/analytics.service.spec.ts` (2 tests: GET /report/adoptions-by-breed and GET /api/audit)
   - `src/app/features/auth/register/register.spec.ts` (1 test: public registration always submits the ADOPTER role)
   - `src/app/features/animals/animal-list/animal-list.spec.ts` (1 test: the gender staff choose is saved for a new animal, and a negative age is refused)
   - `src/app/features/store/store/store.spec.ts` (3 tests: quick stock clicks, a failed stock change, and refusing a negative price)
   - `src/app/features/animals/animal-detail/animal-detail.spec.ts` (4 tests: rejects weekend meet-and-greets and ones that run past closing time, and allows a future weekday booking)

4. **Build for production:**
   ```bash
   npm run build
   ```

## AI Tools & Engineering Process

This project was built using an incremental, developer-directed workflow combining Google Gemini, GitHub Copilot (VS Code), and Claude Code, governed by project-specific rules committed in AGENTS.md:
- **Google Gemini:** Used for initial Angular workspace architecture, scaffolding standalone components and Angular Signals services (AuthService, CalendarStateService, AnimalService, StoreService, AnalyticsService), debugging Spring Boot ↔ Angular REST API contract mismatches (OrderController query params, PUT /animals/{id} adoption updates, and PUT /orders/{id}/ship), troubleshooting Angular bootstrap/Zone.js configuration (NG0908), and drafting unit test suites (calendar-state.service.spec.ts, auth-interceptor.spec.ts, store-service.spec.ts).
- **GitHub Copilot (VS Code):** Used for inline TypeScript/SCSS completions, template refactoring, and repetitive form/table markup inside VS Code.
- **Claude Code:** Used on 26 and 27 December to review the project, find calendar and cart bugs, and write the fixes, their regression tests, the lazy-loaded routes, the busy-slot display, past-time blocking, and the GitHub Actions workflow. It also added the animated pets on the sign-in and sign-up pages, fixed the adoption report and audit log order, and wrote the backend access rules and their tests. On 27 December it also added the closing-time rule, split the calendar into smaller components, wrote the password hashing and other backend checks, and helped move the database to Neon. It drafted the matching README and DEVLOG updates.
- **ChatGPT:** Used to generate the pet pictures in public/pets/. Claude Code resized them and connected them to the pet avatar component.
- **Project Instruction File (AGENTS.md):** Committed at the repository root to enforce strict TypeScript, Angular Signals state management, role-based access rules (ADOPTER vs. STAFF), exact backend JSON/endpoint contracts, and small incremental commits.
- **Development Log (DEVLOG.md):** Chronological log documenting architectural decisions, bugs encountered and resolved, and milestone progress.