# Development Log — PetParadise Adoption, Care & Supply Studio

## 2026-12-01 — Project Kickoff & Backend Pivot
- **What I worked on:** 
    - Reviewed professor's proposal approval feedback and updated the Spring Boot backend (`Pet-Paradise`) to replace the shared `X-API-Key` filter with JWT authentication (`ADOPTER` and `STAFF` roles) and server-side appointment time-overlap validation (`409 Conflict`). 
    - I also deployed my backend on Render.
- **Decisions made:**
  - Separated frontend and backend into two repositories so the Angular commit history stays clean and focused.
  - Made the Week/Day Appointment Calendar the architectural centerpiece using Angular Signals for optimistic drag-and-drop updates and rollback.
- **Issues & fixes:** Found a bug in my original `AppointmentService.updateAppointment` where `timeOfAppointment` wasn't being saved; fixed it and added 45-minute (`VET`) and 90-minute (`GROOMING`) interval overlap checks.


## 2026-12-05 - Angular Frontend Setup, Angular Workspace
- **What I worked on:** 
    - Initialised and setup the angular front end.
    - Created the project repository and committed my first committed
    - Wrote the devlog file and updated it.
    - Used AI to assist me with writing the AGENTS.md file so the AI follows the rules and guidelines clearly to help with project flow and control.
    - Created the file which ensures that every service and component has strict TypeScript interfaces which match my Spring Boot JSON responses.
    - Added the `AuthService` (Signals + `localStorage` session persistence) as well as the `authInterceptor` (`Bearer` token injection + `401`/`403` handling)
    - Created the `authGuard` / `staffGuard` (`CanActivate` functional guards). The authGuard file is used to enforce login and role access (staffGuard for /analytics or stock management).
    - Added the different services and their functionalities. Added the analyticsService, animalService, authService, calendarService and storeService.
    - Created an authentication feature which incorporates login and registration.
    - Added the HTML, SCSS and TS code for the Calendar feature. 
    - Updated the app.routes.ts so /login and register work publicly, /calendar is protected by authGuard, and any unknown URL redirects cleanly- 
    - Created accessible `LoginComponent` and `RegisterComponent` separated into `.ts`, `.html`, and `.scss` files with `<label for="...">` bindings, loading/error alerts, and demo credential fill buttons for `STAFF` and `ADOPTER` accounts.
    - **Issues & fixes:** 
        - Found some bugs in the code in the first few lines where there are imports. I fixed the names so that the services have the correct names.
        - Used AI to help me fix the code in appointment-calendar, before it was "from '../calendar-state.service';" and it got changed to "from '../../../core/services/calendarStateService";
        - I also changed the readOnly hours variable, it was previously empty. Now mArray.from creates an array with 8 items, and the callback calculates each item. 8 means that the callback runs 8 times. Index goes from 0 to 7. Index + 9 makes each value go from 9 to 16. So hours become [9, 10, 11, 12, 13, 14, 15, 16] hour slots from 9 AM to 4 PM.
        - I had a white screen when I tried to open my angular app on my local host 4200 port which meant I clearly had an error. According to my research, I could figure the problem out using inspect. I right clicked and clicked inspect to see if I could figure out what was wrong. It said main.ts:6 RuntimeError: NG0908: In this configuration Angular requires Zone.js. My angular app was generated as a zoneless application (provideZonelessChangeDetection()), so adding provideZoneChangeDetection() caused Angular to look for zone.js. I had to change my app.config.ts file so it uses provideZonelessChangeDetection.
- **Where AI helped & where I steered it:**
  - Used AI to scaffold the Signals-based `AuthService`, functional route guards, and separated component files. Steered the file structure to keep components split cleanly into `.ts`/`.html`/`.scss` and committed each service/feature incrementally.
- **Next steps:**
  - Adding the Adoption Feature

    ## 2026-12-09 — Committed Uncommitted files, Calendar Cancellation, Staff Creation Forms, Pet Details, Matcher & Deployment Prep
  - **What I worked on:** 
    - I committed some files which were previously not added. The files were originally updated and modified on 5th December 2026.
    - I added the Adoption feature to the animalService.ts
    - I added the Order Feature. This feature enables customers to place orders from the store.
    - I added the Store Feature. This feature enables for the store to sell its products.
    - I also added the Matcher Feature. This feature enables adopters to be matched with their ideal pets by comparing their lifestyles and needs.
    - Enhanced `AppointmentCalendarComponent` and `CalendarStateService` with optimistic appointment cancellation (`DELETE /appointments/{id}`) and automatic rollback on failure.
    - Added Staff management flows to `AnimalListComponent` (`+ Add New Animal` form via `POST /animals/animals`) and `StoreComponent` (`+ Add New Product` form via `POST /products/products`), while keeping one-click pet adoption (`POST /api/adoptions`) and shopping cart checkout scoped to `ADOPTER` accounts.
    - Built the parameterized pet profile page (`AnimalDetailComponent` at `/animals/:id`) and the `MatcherComponent` (`/matcher` calling `POST /api/adoptions/matches`).
   
  - **Issues & fixes:** 
    - Fixed module name in the app.routes.ts file so it is correct
    - Removed extra div which was in the appointment-calendar.html file
    - Had a missing signal here: this.showAddModal.set(false). It caused problems for me so I asked AI for assistance to help sort out the missing signal.

  - **Next steps:**
    - Deploy `Pet-Paradise-Frontend` to Vercel for the December 14 checkpoint, and write the 3 required calendar unit tests in `calendar-state.service.spec.ts`.
    - Add `vercel.json` for SP 
    - Update `README.md` with live Render API links, demo `STAFF` and `ADOPTER` credentials, and local setup instructions ahead of the December 14 checkpoint.
