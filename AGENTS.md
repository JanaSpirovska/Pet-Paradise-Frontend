# PetParadise Adoption, Care & Supply Studio — AI Coding Instructions

## 1. Tech Stack & Code Standards
- **Framework:** Modern Angular (standalone components, no NgModules) with strict TypeScript (`strict: true`, no `any`).
- **State Management:** Use Angular Signals (`signal`, `computed`) for reactive UI and calendar state, and RxJS `HttpClient` for asynchronous API calls.
- **Styling & Accessibility:** Use custom SCSS with CSS custom properties (`--color-primary`, `--color-danger`, `--color-bg`) defined in `src/styles.scss`; do not install Bootstrap or Tailwind unless requested. Use semantic HTML5 landmarks (`<header>`, `<nav>`, `<main>`, `<section>`, `<article>`), responsive mobile/desktop layouts, full keyboard navigation, and explicit `<label for="...">` tags on every form input.

## 2. Backend API & Authentication (`ADOPTER` vs `STAFF`)
- **Base URL:** Read from `src/environments/environment.ts` (`apiUrl`). Never hardcode `localhost` or Render URLs inside services or components.
- **Auth Endpoints:**
  - `POST /api/auth/login` -> `{ token, customerId, name, role }`
  - `POST /api/auth/register` -> `{ token, customerId, name, role }`
- **JWT Interceptor (`authInterceptor`):**
  - Attach `Authorization: Bearer <token>` on all outgoing API calls.
  - Handle `401 Unauthorized` by clearing the stored session, setting a *"Session expired"* message, and redirecting to `/login`.
  - Handle `403 Forbidden` by showing a clear *"Access denied"* alert.
- **Role Permissions:**
  - `ADOPTER`: views and reschedules only their own appointments (`GET /appointments/my`, `PUT /appointments/{id}`), browses animals/store, and views only their own orders (`GET /orders/customer/{id}`, `POST /orders`). Adopters may adopt an available animal (`PUT /animals/{id}` with status `ADOPTED`).
  - `STAFF`: views and reschedules all appointments (`GET /appointments/appointments`), manages product stock (`PUT /products/{id}`), and views `/analytics` (`GET /report/adoptions-by-breed`, `GET /api/audit`).
- **Exact Backend Endpoints & JSON Shapes:**
  - Animals: `GET /animals/animals` (paginated `{ content, totalElements, totalPages, number, size }`), `GET /animals/{id}`
  - Matcher: `POST /api/adoptions/matches` (accepts `CustomerProfile`, returns `Animal[]`)
  - Products & Orders: `GET /products/products` (paginated), `POST /orders?customerId={id}` (body: `{ [productId: number]: quantity }`), `GET /orders/customer/{id}` (paginated)
  - Order JSON uses `shippingStatus` and `orderItems` (each with `quantity` and a `product`); calculate totals from item quantities and product prices.
  - JSON field names: `Animal` serializes `"status"` (`AVAILABLE` | `ADOPTED` | `DELETED`) and `"goodWithKids"`. `Appointment` serializes `"timeOfAppointment"` (ISO string) and `"customer"` (nested object `{ id, name }`, so check `appointment.customer?.id ?? appointment.customerId`).

## 3. Centerpiece Feature: Appointment Calendar ("The Hard Part")
- **Views:** Provide both a **Week view** and a **Day view** of appointments.
- **Interactions:**
  - Support drag-and-drop rescheduling to a new time slot.
  - Provide a full **keyboard alternative** for moving appointments (arrow keys to shift day/time slot + Enter to confirm, or an accessible reschedule control on each appointment card).
- **Overlap & Optimistic Rollback Rules:**
  - Appointment durations: `VET` = 45 minutes, `GROOMING` = 90 minutes, `MEET_AND_GREET` = 30 minutes.
  - Show immediate visual overlap feedback while dragging/previewing.
  - Apply moves **optimistically** in Signals state so the UI updates immediately, then send `PUT /appointments/{id}` to the server.
  - If the server rejects the move (`409 Conflict` or network error), **roll back immediately** to the previous time slot and display a clear error banner.
  - Keep only one move request in flight per appointment and queue the latest one, so **two quick moves in a row** reach the server in order.
- **Role Enforcement on Calendar:** Adopters can only move their own appointments (`(appointment.customer?.id ?? appointment.customerId) === currentUser.customerId`); Staff can move any appointment.

## 4. Supporting Screens & Resilience
- Supporting routes: `/animals`, `/animals/:id` (parameterized route), `/matcher` (`POST /api/adoptions/matches`), `/store`, `/orders`, and `/analytics` (`STAFF` only).
- Every API-connected view must display clear **loading** (accounting for cloud cold starts), **empty**, and **error** states.

## 5. Testing & Git Workflow Guardrails
- **Unit Tests (`.spec.ts`):** Write meaningful unit tests covering:
  1. Appointment overlap rules (`VET` 45m vs `GROOMING` 90m).
  2. Optimistic rollback when the server returns `409 Conflict`.
  3. Two rapid consecutive moves on the same appointment.
- **Incremental Process:** Generate or modify **at most one service or one component per prompt** so changes can be reviewed, tested, and committed in small, logical Git commits. Do not leave unused boilerplate or dead code.