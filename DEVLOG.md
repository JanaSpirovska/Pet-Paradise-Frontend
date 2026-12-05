# Development Log — PetParadise Adoption, Care & Supply Studio

## 2026-12-01 — Project Kickoff & Backend Pivot
- **What I worked on:** Reviewed professor's proposal approval feedback and updated the Spring Boot backend (`Pet-Paradise`) to replace the shared `X-API-Key` filter with JWT authentication (`ADOPTER` and `STAFF` roles) and server-side appointment time-overlap validation (`409 Conflict`).
- **Decisions made:**
  - Separated frontend and backend into two repositories so the Angular commit history stays clean and focused.
  - Made the Week/Day Appointment Calendar the architectural centerpiece using Angular Signals for optimistic drag-and-drop updates and rollback.
- **Issues & fixes:** Found a bug in my original `AppointmentService.updateAppointment` where `timeOfAppointment` wasn't being saved; fixed it and added 45-minute (`VET`) and 90-minute (`GROOMING`) interval overlap checks.

## 2026-12-02 — Angular Workspace & Auth Plumbing
- **What I worked on:** Initialized standalone Angular project, added `CLAUDE.md` instruction file, and built `AuthService` + `authInterceptor`.
- **Next steps:** Build login/register screens, role route guards, and the `CalendarStateService` with unit tests before the Dec 14 checkpoint.


## 2026-12-05 - Angular Frontend Setup
- **What I worked on:** I created and setup the angular frontend as well as the DEVLOG file. I also set up the general rules file called AGENTS.md which the AI needs to follow in order for the project to function and flow smoothly.
