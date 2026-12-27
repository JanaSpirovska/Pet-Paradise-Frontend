# Development Log — PetParadise Adoption, Care & Supply Studio

## 2026-12-01 — Project Kickoff & Backend Pivot
- **What I worked on:**
  - Reviewed professor's proposal approval feedback and updated the Spring Boot backend (`Pet-Paradise`) to replace the shared `X-API-Key` filter with JWT authentication (`ADOPTER` and `STAFF` roles) and server-side appointment time-overlap validation (`409 Conflict`).
  - Deployed the Spring Boot backend on Render.
- **Decisions made:**
  - Separated frontend and backend into two repositories so the Angular commit history stays clean and focused.
  - Made the Week/Day Appointment Calendar the architectural centerpiece using Angular Signals for optimistic drag-and-drop updates and rollback.
- **Issues & fixes:**
  - Found a bug in my original `AppointmentService.updateAppointment` where `timeOfAppointment` wasn't being saved; fixed it and added 45-minute (`VET`) and 90-minute (`GROOMING`) interval overlap checks.

## 2026-12-05 — Angular Frontend Setup & Workspace Architecture
- **What I worked on:**
  - Initialized and set up the Angular frontend workspace, created the GitHub repository, and pushed the initial commit.
  - Created and updated the development log (`DEVLOG.md`).
  - Used AI to assist with writing `AGENTS.md` so AI tools follow project rules, conventions, and workflow guardrails consistently.
  - Created strict TypeScript interfaces matching the Spring Boot JSON responses across every service and component.
  - Added `AuthService` (Angular Signals + `localStorage` session persistence) and `authInterceptor` (`Bearer` token injection + `401`/`403` handling).
  - Created `authGuard` and `staffGuard` (`CanActivate` functional guards) to enforce authentication and role-based access (such as `staffGuard` for `/analytics` and stock management).
  - Implemented core services and their functionalities: `analyticsService`, `animalService`, `authService`, `calendarService`, and `storeService`.
  - Built the authentication feature with accessible `LoginComponent` and `RegisterComponent` split into `.ts`, `.html`, and `.scss` files with `<label for="...">` bindings, loading/error alerts, and demo credential fill buttons for `STAFF` and `ADOPTER` accounts.
  - Added the HTML, SCSS, and TypeScript code for the Appointment Calendar feature.
  - Updated `app.routes.ts` so `/login` and `/register` are public, `/calendar` is protected by `authGuard`, and unknown URLs redirect cleanly.
- **Issues & fixes:**
  - Fixed incorrect import paths and service naming mismatches across the top of component files (e.g., updating `from '../calendar-state.service'` in `appointment-calendar` to `from '../../../core/services/calendarStateService'`).
  - Updated the `readonly hours` array from empty to `Array.from({ length: 8 }, (_, index) => index + 9)`, generating `[9, 10, 11, 12, 13, 14, 15, 16]` for 9:00 AM to 4:00 PM time slots.
  - Debugged a blank white screen on `localhost:4200` using browser DevTools (`RuntimeError: NG0908: In this configuration Angular requires Zone.js`). Because the app was generated as a zoneless Angular application, switching `app.config.ts` from `provideZoneChangeDetection()` back to `provideZonelessChangeDetection()` resolved the crash.
- **Where AI helped & where I steered it:**
  - Used AI to scaffold the Signals-based `AuthService`, functional route guards, and separated component files. Steered the architecture to keep components cleanly split into `.ts`/`.html`/`.scss` files and committed each service and feature incrementally.
- **Next steps:**
  - Add the Adoption feature.

## 2026-12-09 — Uncommitted Files, Calendar Cancellation, Staff Forms, Pet Details & Matcher
- **What I worked on:**
  - Committed previously uncommitted files that had been created and modified on December 5, 2026.
  - Added the Adoption feature to `animalService.ts`.
  - Added the Order feature so customers can place orders from the store.
  - Added the Store feature to display and sell pet products.
  - Added the Pet Matcher feature so adopters can compare their lifestyle and preferences against available pets.
  - Enhanced `AppointmentCalendarComponent` and `CalendarStateService` with optimistic appointment cancellation (`DELETE /appointments/{id}`) and automatic rollback on failure.
  - Added Staff management flows to `AnimalListComponent` (`+ Add New Animal` form via `POST /animals/animals`) and `StoreComponent` (`+ Add New Product` form via `POST /products/products`), while keeping one-click pet adoption (`POST /api/adoptions`) and shopping cart checkout scoped to `ADOPTER` accounts.
  - Built the parameterized pet profile page (`AnimalDetailComponent` at `/animals/:id`) and `MatcherComponent` (`/matcher` calling `POST /api/adoptions/matches`).
- **Issues & fixes:**
  - Fixed a module name typo in `app.routes.ts`.
  - Removed an extra closing `</div>` in `appointment-calendar.html`.
  - Resolved a missing signal update (`this.showAddModal.set(false)`) with AI assistance so modal visibility state updates cleanly.
- **Next steps:**
  - Add `vercel.json` for SPA client-side routing support.
  - Deploy `Pet-Paradise-Frontend` to Vercel for the December 14 checkpoint.
  - Write the 3 required calendar unit tests in `calendar-state.service.spec.ts`.
  - Update `README.md` with live Vercel and Render links, demo `STAFF` and `ADOPTER` credentials, and local setup instructions ahead of the December 14 checkpoint.

## 2026-12-10 — Bug and Feature Fixing, Vercel JSON file, Updated README & DEVLOG
- **What I worked on:**
  - Added `vercel.json` for SPA client-side routing support.
  - Updated the README file
  - Updated the DEVLOG file
  - Fixed the Order feature so that it works, it had a problem since POST was being sent without the ID of the customer. It previously did not let me place any orders.
  - Fixed the Adoption problem, it would not let me adopt an animal. It also did not update the status of the adopted animal after an adoption occured.
  - Added a new file to conduct testing
  - Changes app.spec.ts so that more tests are passed
- **Issues & fixes:**
  - Fixed a module name typo in `app.routes.ts`.
  - When I was testing my application, I noticed that I could not place an order. I used AI to help me identify the issues by comparing my frontend with my backend. There were two problems with placing an order.
   1 - POST /orders requires @RequestParam("customerId") Long customerId in the query string (POST /orders?customerId=2), which is why sending POST /orders without ?customerId=... returned a 400 Bad Request. 
   2 - Fetching a customer's orders is mapped at GET /orders/customer/{customerId} (not /orders/my).
  - I also came across a problem when it comes to the adoption, I could not adopt an animal. AdoptionController    only has @PostMapping("/matches") — there is no POST /api/adoptions endpoint! That's why clicking Adopt failed with 404 Not Found (or 405). FIX - Update adoptAnimal to accept the Animal object and send PUT /animals/{id} with status: 'ADOPTED':
  - I tested the fixes and came across different problems, animals could be adopted but their statuses do not change! Turns out, I had a bug in my backend file 'AnimalService.java'. It copies every single field from updatedAnimal (animalName, age, gender, breed, etc.), except animal.setStatus(...) is completely missing!
  - Fixed the AdoptionService in the java backend so that it fully works now. It now shows the status and disables the option to adopt an animal since it has already been adopted.
  - Couldn't view my order after placing it so I checked the backend, my Order.java entity had some problems.     @OneToMany was missing cascade = CascadeType.ALL.
  - When testing the application, I came across a different problem. When I tried to move an appointment to the next hour when there was an appointment already there, one appointment got deleted automatically. I had to fix this by implementing safeguards. I also added a prompt so that the user can confirm if they want to delete an appointment. This was added incase of accidental deletion.
  - Tried to fix the OrderItem.java entity so that it doesnt say "items may be out of stock" when someone tries to place an order.
- **Next steps:**
  - Deploy to Vercel
  - Fix the Order problem, it still says items are out of stock

## 2026-12-11 — Bug Fixing, Vercel Deployment
- **What I worked on:**
  - Tried to fix the problem with the "out of stock message when placing an order". When I tried again it said this: "Checkout failed: Unexpected token ']', ..."derItems":]}}]}}]}}]"... is not valid JSON (HTTP 201)". Fixed the import on the storeService file. 
  - Deployed frontend to vercel
- **Issues & fixes:**
  - Fixed the problem when placing an order.
  - Fixed the backend file Product.java to include JsonIgnore
  - **Next steps:**
  - Display order history so that the customers can see their orders
  - Display the appointments on the calendar which have been booked by other customers

## 2026-12-13 — Updated README, Bug Fixing
- **What I worked on:**
  - Updated README to include the AI tools used for this engineering process
  - Worked on fixing the orders page so orders can be seen. Tested it out on the browser and it didn't work. Afterwards I tried again and it gave me HTTP 500. I realised that the problem was probably with the backend.
  - Redeployed the latest version of the frontend to Vercel
- **Issues & fixes:**
  - Fixed the problem with the orders by changing the backend. Had AI help me with fixing the backend so it used PostgreSQL
- **Next steps:**
  - Testing the app  
  

## 2026-12-20 — Professor Feedback, UI Polish, Staff Order Shipping & Stock Deduction
- **What I worked on:**
  - Addressed professor feedback as clean, logical working-step commits instead of file-by-file commits:
  - Committed removal of the 4 unused Angular CLI stub services (`analytics.ts`, `animal.ts`, `auth.ts`, `store.ts`) and duplicate test file (`calendar-state.service.ts`) (`48301ea`).
  - Upgraded `AppointmentCalendarComponent` so that it cointains an accessible keyboard rescheduling flow using `Enter`/`Space` Arrow keys so that the user can preview the slots and see where they can put them. The `Enter` key is used to confirm, the `Escape` key is to cancel.
  Focus restoration is implemented using `afterNextRender`, `aria-live` status announcements. This means that afterNextRender waits until Angular finishes drawing the card in its new slot, finds it by data-app-id and calls focus so that a keyboard user can keep pressing enter or arrow keys immediately without losing their place. Meanwhile, aria-live automatically reads out updates since sighted users can see the green or red target highlights when they press the arrow keys while screen reader users wouldn't be able to tell that a conflict has occurred. I also implemented the missing `←` shift button and fix the nested btn-cancel.
  - Updated the `README.md` file with the verified Vercel production URL. I also added the updated keyboard instructions and fixed the unit test file path.
  - I redesigned the app's custom SCSS with the help of AI with a "Warm Coastal Sanctuary" design system with `Plus Jakarta Sans` fonts. I included a sticky gradient navar, polished cards, forms, pills and tables across every page. I previewed the redesign in a Before/After HTML preview before deciding to commit it.
  - I added Staff order management wired to the existing backend endpoints (`GET /orders` and `PUT /orders/{id}/ship`): added `getAllOrders()` and `shipOrder()` to `StoreService`. These were added so that the staff can ship the orders to the customers. I updated `OrdersComponent` with a **Ship Order** action and colour-coded status pills (`PENDING`, `PROCESSING`, `SHIPPED`, `DELIVERED`), and exposed the `/orders` nav link to `STAFF` as **Manage Orders** so that orders can be viewed and managed.
  - Updated the Spring Boot backend to be able to validate the quantities and check the stock as well as update it. Items can be marked as out of stock when they reach a quantity of 0.
  - Executed the following command so PostgreSQL doesn't reject OUT_OF_STOCK when stock hits 0: ALTER TABLE product DROP CONSTRAINT IF EXISTS product_status_check;
- **Decisions made:**
  - Decremented the product stock in the backend method which is called `createOrder` in OrderService. So whenever an order is made the stock decreases of the purchased product/products.
  - Extracted shared primitives (`.page-header`, `.subtitle`, `.btn-primary`, `.badge`, `.status-box`, `.banner`, `.loading`, `.kbd-target-indicator`) into `src/styles.scss` to reduce duplication and meet Angular's `4kB` component style budget.
  - Set `optimization.fonts.inline: false` in `angular.json` so `ng build` succeeds cleanly in offline/restricted environments while browsers still load Google Fonts online.
 - **Issues & fixes:**
  - Production `ng build` failed trying to inline Google Fonts over the internet; disabling font inlining in `angular.json` fixed the build.
  - Trimmed `appointment-calendar.scss`, `store.scss`, and `animal-list.scss` warnings down to **0 errors, 0 warnings** (`420.82 kB` initial bundle).
  - Fixed a backend Maven compilation error on Render where `OrderService.java` had been accidentally replaced with only the `createOrder` method; restored the full class with the updated stock-deduction logic.
  - Fixed a missing comma syntax error in `ProductStatus.java` (`AVAILABLE, DELETED, OUT_OF_STOCK`) and updated `OrderService.createOrder` to call `product.setProductStatus(ProductStatus.OUT_OF_STOCK)` (matching the `Product` entity setter), confirming the backend compiles and deploys cleanly on Render.
  - Updated `JwtAuthFilter` on the backend to restrict `GET /orders` and `PUT /orders/{id}/ship` to `STAFF` tokens (`403 Forbidden` for `ADOPTER`), while keeping `POST /orders` and `GET /orders/customer/{id}` accessible to adopters.
- **Next steps:**
  - Run `ng test --watch=false` and perform a final end-to-end check on `https://pet-paradise-frontend.vercel.app` across both `STAFF` and `ADOPTER` accounts ahead of the December 27 submission.
  - Verify `SecurityConfig` on the backend restricts `GET /orders` and `PUT /orders/{id}/ship` to `STAFF`.
  - Clean up the test documentation in `README.md` (since `2e29e32` removed `app.spec.ts` and `appointment-calendar.spec.ts`) and replace the placeholder `https://onrender.com` Swagger link once the exact endpoint is confirmed.
  - Perform final end-to-end testing on the live Vercel + Render deployment for both `STAFF` and `ADOPTER` accounts.

## 2026-12-21 — Product Creation and Staff Audit Log Fixes
- **What I worked on:**
  - Investigated why staff couldn’t add new products and why the audit log wasn’t showing.
  - Updated the product service to send and read the backend’s `productStatus` field, while keeping the frontend’s `status` field consistent. The reason why products couldn't be added was because of this mismatch of names.
  - Updated analytics to read report and audit entries from the backend’s paginated `content` response. So it is now responsive and staff can look at the analytics.
  - Corrected the README’s Swagger link for the documentation and updated its notes about the product and analytics API responses.
  - Added animal editing and animal deletion so staff can modify animals and their details.
  - Added new species so there are more species in the pet store, adopters now have a wider variety of pets to choose from. I also added more species for the sake of realism.
- **Issues & fixes:**
  - Product data used different status field names in the frontend and backend, so I aligned the service mapping with the API.
  - The audit and adoption report endpoints return paginated data, not plain arrays. The analytics page now reads their `content` arrays.
  - Had a problem with deploying the backend due to markers, used AI to help me remove them, commit and push the backend files.
- **Testing:**
  - `npm run build` passed.
  - `npm test -- --watch=false` passed (3 tests).
- **Next steps:**
  - Test product creation and audit log display in the deployed app using a staff account.
- **Dev Note**
  - The commits didn't want to be committed so that is why there are 3 sudden commits. It had 3 local commits to push but it was 1 commit behind.  

## 2026-12-22 — Reviewed Professor's slides from yesterday, changed the auth-interceptor.ts file
- **What I worked on:**
  - Imported environment, added import { environment } so the interceptor knows the exact backend API URL
  - Checked isOwnApi before attaching the token.
  - Scoped 401/403 handling to isOwnApi so it only logs the user out or sets a global permission error when the 401/403 actually comes from my backend API.
  - Ran ng test --watch=False to see how many tests pass, all tests passed!
- **Why this was done**
  - It prevents any token leaks. This Angular interceptor sees every HTTP request that the app makes. Without isOwnApi, if data is fetched from a third party url then the secret bearer token header would be accidentally sent to that specific third party server. This is a security rule from lecture 12.

## 2026-12-23 — Double-Failure Rollback Fix, Workday Calendar Navigation & Expanded Unit Tests
- **What I worked on:**
  - Fixed the double-move rollback edge case in `CalendarStateService` by adding a `confirmedSlot` map so each appointment's last server-confirmed time is tracked. If an appointment is moved too quickly and both requests fail, it will revert back ot it's original confirmed slot.
  - Updated `AppointmentCalendarComponent` with `nextWorkday(new Date())` so that the schedule and quick-booking form automatically open on today's date or skips from Saturday/Sunday to Monday so that the 5 day workweek stays on weekdays only. I also added new buttons such as  `Prev`, `Today` and `Next`.
  - I upgraded to unit test suite from only 6 tests to 17 tests across 4  spec files. Thes 4 files cover double-failure rollback, the meet-and-greet 30 minute overlap rules, unauthorised move blocking and `authInterceptor` origin/401/403 behaviou, as well as `StoreService` stock caps and checkout.
  - Shifted the seeded PostgreSQL appointments forward into the current week via pgAdmin so that the demo appointments appear immediately when opening the calendar.
  - When testing out the calendar, I realised that appointments could still be booked on weekends. I changed appointment-calendar.ts so that appointments can only be booked or moved on weekdays (Monday–Friday), displaying a banner message if a user selects or drags onto Saturday or Sunday.
  - Added a new file to conduct tests `appointment-calendar.spec.ts`, it helps to track the keyboard movement and the buttons. 
- **Things I got stuck on & how I got unstuck:**
  - Initial `authInterceptor` and `StoreService` unit tests failed because they seeded guessed `localStorage` keys instead of signing in through `AuthService.login(...)`, and `StoreService.placeOrder()` returns `Observable<void>` rather than emitting the created `Order`; updating the tests to authenticate via `AuthService.login(...)` and assert observable completion made all 17 tests pass.
  - Noticed that snapping `Today` to Monday of the current week set the Start Date input back to the 21st instead of today (the 23rd), and realised opening on a weekend would show Sat/Sun columns; switched to `nextWorkday(new Date())` so weekdays stay on the exact current day while weekends advance cleanly to Monday.
- **Next steps:**
  - Run a final Incognito check before the December 27 deadline.

## 2026-12-24 — Confirmed-Slot Rollback When First Rapid Move Succeeds
- **What I worked on:**
  - Updated `CalendarStateService.moveAppointmentOptimistic` so any successful `PUT` response updates `confirmedSlot` immediately even while a newer move is still in flight; if the first of two rapid moves succeeds and the second fails, the calendar now rolls back to the first move's confirmed slot rather than the pre-move slot.
  - Added regression test `6b` in `calendar-state.service.spec.ts` verifying this exact sequence (bringing the suite to **21 passing unit tests** across 5 test files).

## 2026-12-25 — Expanding Unit Test Coverage Across Route Guards, Analytics & Animal Matcher
- **What I worked on:**
  - Added unit tests for `authGuard` and `staffGuard` (`src/app/core/guards/auth-guard.spec.ts`, 4 tests) verifying unauthenticated redirects to `/login`, `ADOPTER` blocking from staff-only routes with a `403` error alert, and `STAFF` access.
  - Added unit tests for `AnalyticsService` (`src/app/core/services/analytics.service.spec.ts`, 2 tests) verifying `GET /report/adoptions-by-breed` and `GET /api/audit`.
  - Expanded `src/app/core/services/animalService.spec.ts` (from 1 to 5 tests) to test lifestyle matching (`POST /api/adoptions/matches`), multi-page pagination aggregation in `getAllAnimals`, default payload values in `createAnimal`, and `deleteAnimal`.
  - Verified all **31 unit tests across 7 test suites** pass cleanly via `ng test --watch=false` and updated `README.md`.
  - Trimmed `appointment-calendar.scss` slightly below Angular's 4 kB component style budget so `ng build` completes with zero warnings.
  - Added cohesive animal-themed UI polish matching the Warm Coastal Sanctuary palette across the app, committed and pushed in 3 build-safe working steps:
  - Added a subtle repeating SVG paw-print background pattern, reduced-motion-safe animation keyframes, navbar brand paw wiggle on hover, and peeking flat-vector Dog (Login) and Cat (Register) illustrations.
  - Added a reusable standalone `PawLoaderComponent` (3 staggered bouncing paw prints for cold-start/loading states across `/calendar`, `/animals`, `/animals/:id`, and `/orders`), service badge icons on calendar cards (`VET` cross, `GROOMING` sparkles, `MEET_AND_GREET` heart), and an empty-orders cat-in-a-box illustration.
  - Added a reusable standalone `PetAvatarComponent` with unique custom flat-vector SVG illustrations for **all 15 supported species** (`DOG`, `CAT`, `RABBIT`, `HAMSTER`, `GUINEA_PIG`, `CHINCHILLA`, `PARROT`, `FERRET`, `HEDGEHOG`, `RAT`, `MOUSE`, `TURTLE`, `LIZARD`, `SNAKE`, `FISH`) — energy-tinted circular backgrounds, happy closed-eye smiles when adopted, **`Home ♥`** corner ribbons, and **`♥ Adopt`** buttons across `/animals`, `/animals/:id`, and `/matcher`.
- **Decisions made:**
  - Used custom inline SVGs (zero external image URLs) inside shared standalone components (`PetAvatarComponent` and `PawLoaderComponent`) and placed shared decorative CSS in `src/styles.scss` so every species looks consistent across OS/browsers while keeping component stylesheets lean and avoiding `any`.
  - Previewed both the cute design ideas and an all-15-species contact sheet as interactive HTML previews before committing.
  - Upgraded the Supply Store (`/store`), Cart, Orders (`/orders`), Analytics (`/analytics`), Matcher (`/matcher`), and global shell:
  - Added Signal-based category filter pills (`All`, `Food`, `Toys`, `Accessories`, `Clothing`, `Furniture`, `Habitats`), live product search, inline category SVG icons, and warm amber `Only X left!` low-stock badges (`0 < quantity <= 3`).
  - Added `−` / `+` cart quantity steppers (`updateCartQuantity`, capped at available stock) and a live navbar cart count badge on the `Store` link.
  - Added expandable order line-item details (`Details` / `Hide`) on `/orders` so adopters and staff can inspect purchased quantities and subtotals per order.
  - Added 3 KPI summary cards (`Total Adoptions`, `Most Adopted Breed`, `Audit Events Loaded`) and a pure-CSS horizontal bar chart for adoptions by breed on `/analytics`.
  - Added `<app-paw-loader>` across `/store`, `/analytics`, and `/matcher`, a curious head-tilted dog SVG empty state on `/matcher`, and a grounded site `<footer>` with a Render cold-start note.
- **Issues & fixes:**
  - Cleared the remaining `appointment-calendar.scss` and `store.scss` style budget warnings by removing duplicate `.loading` and unused `.cat-tag` rules and moving `.sr-only` into `src/styles.scss`, bringing `ng build` to **0 errors, 0 warnings** (`499.46 kB`) with all **31 unit tests** passing across 7 suites.
- **Next steps:**
  - Run a final Incognito end-to-end check on the live Vercel + Render deployment across both `ADOPTER` and `STAFF` accounts on December 26–27 before submitting.

## 2026-12-26 — Final Access, Booking and Documentation Checks
- **What I worked on:**
  - Removed public STAFF role selection from registration and made the frontend submit new accounts as `ADOPTER`. The backend now independently forces public registrations to `ADOPTER`. This is so it is stricter when it comes to creating a staff account. Only adopter accounts can be created through the sign-up form.
  - Blocked Saturday and Sunday meet-and-greet bookings with a clear message, matching the calendar's weekday-only policy. Before this, people could book a weekend even though the calendar only covers weekdays.
  - Added an alert for global access denied messages so staff-only route denials are visible after redirecting away from login.
  - Fixed the README setup command formatting and updated its test suite paths and counts so it is accurate.
  - Verified the deployed STAFF and ADOPTER demo accounts sign in and receive their role-appropriate navigation. This was done to make sure each role only sees its own pages.
- **Testing:**
  - `npm test -- --watch=false`: **36 tests passed across 10 test files**.
  - `npm run build`: passed with no warnings.
  - Focused registration, weekend meet-and-greet, and app-shell access-message tests passed.
  - The backend registration regression test could not be run locally because the installed JDK 25 is incompatible with this backend's current Lombok/compiler setup. The backend fix was pushed and the deployed API was reachable; repeat role-enforcement verification after deployment.
  - Completed that check later the same day in Swagger: a register request with `"role": "STAFF"` returned `200` and created the account as `ADOPTER`, so the deployed server enforces the rule and not just the form. This is so that only new adopter accounts can be created.
- **Later the same day: calendar and cart fixes:**
  - Quick moves: moving an appointment twice quickly sent two requests at once, so late replies could leave the calendar showing a different slot from the server. Each appointment now sends one move at a time, and only the latest waiting move is kept. This is done so that the calendar matches what the server saved.
  - Failed cancellation: restoring the whole old list also undid moves made to other appointments. Now only the cancelled appointment comes back, in the last slot the server confirmed.
  - Weekends: week view, day navigation, the arrow controls and the default booking date now skip Saturday and Sunday.
  - Cart: it stayed filled after logout, so the next user could inherit it. It now empties whenever the session changes. This matters on a shared computer, because the next person could have ordered someone else's items.
  - Busy slots: a 90-minute grooming at 9:00 only filled its first slot, so 10:00 looked free. Covered slots are now shaded and show "Busy until 10:30". This helps users see which slots they can't book because a longer appointment is still running.
  - Past times: the calendar allowed booking or moving an appointment to a time that had already passed. Both are now blocked with a clear message.
  - Performance: pages now load only when they are opened, which cut the initial bundle from 500 kB to 307 kB. The browser downloads less code on the first visit.
  - Automation: added a GitHub Actions workflow that runs the tests and production build on every push to `main`. Its first run passed.
  - Cleanup: fixed uneven indentation, removed an inline style and a duplicate style block, and moved the calendar component test next to its component. I used AI to help me with this part so that my code looks cleaner and nicer.
  - Updated the DEVLOG and README to reflect the current changes of the project.
- **Decision:**
  - Replaced move version numbers with a queue. Versions let the browser ignore old replies, but they cannot control which request the server handles last.
- **Where AI helped:**
  - Used Claude Code to review the project. It found these bugs, wrote the fixes, their tests and the GitHub Actions workflow, and drafted this part of the log.
- **Testing after these fixes:**
  - The new calendar and cart tests failed on the old code and pass on the new code.
  - `npm test -- --watch=false`: **51 tests passed across 10 test files**.
  - `npm run build`: passed with no warnings.
  - I also tested the app to see the new changes, now slots are slightly coloured to reflect their unavailability due to the length of another appointment just before that slot.
  - I also tried to book an appointment on a past date and that does not work now!
- **Change:** replaced the hand-drawn SVG avatars with illustrations of all 15 species, and made them bigger in the lists and on each pet's page. Adopted pets now have a heart badge. On the sign-in and sign-up pages, a puppy and a kitten now peek over the card.
- **Where AI helped:**
  - I generated the pictures with ChatGPT.
  - Claude Code shrank them to small WebP files, updated the pet avatar component and added two tests.
- **Testing:**
  - `ng test --watch=false`: **53 tests passed across 11 test files**.
  - `ng build`: passed with no warnings.

### 26 December: analytics and access rules
- **Problem:** I adopted an animal and then opened the analytics page to see what data would be shown on the screen. I expected to see the total number of adoptions rise by 1 but it stayed at 0. I got confused and checked again and it still said the same thing. The reason was that when I adopted a pet, only the pet's status is changed when adoption takes place, but the report counts adoption records which were never created in the first place.
- **Fix:** the backend now saves an adoption record successfully. The app asks for the newest audit log entries first and for up to 100 different breeds in the adoptions report.
- **Problem:** the app hid the staff buttons but the backend would still accept most of those requests from any user that was signed in.
- **Fix:** the backend now checks the role as well as the account owner and returns 403 when someone isn't allowed to do something.
- **Where AI helped:**
  - Claude Code found the causes, wrote both fixes and their tests. I rewrote the analytics part in my own words.
- **Testing:**
  - Frontend: `ng test --watch=false`: **53 tests passed across 11 test files**.
  - Backend: 8 tests passed, run against an in-memory database. To run them on JDK 25, newer Lombok and Mockito versions were used for the test run only.
  - I now checked the analytics page and it shows the latest adoption entry so it works!
- **Known limitation:** the backend still stores passwords as plain text.
- **Next steps:**
  - Check on Render that `JWT_SECRET` is set. UPDATE - The live backend was using the key from my public code, so someone could have faked a staff login. I set a new private JWT_SECRET on Render. Claude Code checked that the old key no longer works, and both demo accounts still sign in.
  - The Render database expires on 12 January 2027, please keep that in mind!

### 26 December: visual fixes and live check
- **What changed:**
  - Appointment cards now show the client's name and a readable service name instead of "Client #2" and "MEET_AND_GREET". This is done so it is more neat and precise.
  - The calendar's Prev, Today and Next buttons match the rest of the app, and each booking label stays next to its field on phones.
  - The pet page gives the name and details more room on phones.
  - Removed an unused animation so it doesn't take up space.
  - The calendar now shows a message when there are no appointments in the visible week or day.
- **Where AI helped:**
  - Claude Code checked the live pages as both accounts at desktop and phone size, made these fixes and drafted this entry.
- **Testing:**
  - `ng test --watch=false`: **54 tests passed across 11 test files**. `ng build`: passed with no warnings.
  - After adding the calendar message and its test: **55 tests passed across 11 test files**, and the build passed with no warnings.
  - Against the live server, as an adopter: booked, moved and cancelled a test appointment, and placed order #7. Key presses were simulated.
  - The live server now returns 403 when an adopter requests the customer list, and the analytics count a new adoption.

### 26 December: slow server start
- **Problem:** the backend took more than two minutes to answer. Render's free plan puts it to sleep after about 15 minutes without visitors, and then it has to start again from zero. This is why it was taking so long to open.
- **Fix:** I set up UptimeRobot to open the backend every 5 minutes so it doesn't fall asleep. The app and README now say the first request can take up to 3 minutes instead of 30–50 seconds.
- **Where AI helped:**
  - Claude Code noticed the slow start, changed the messages, suggested UptimeRobot, drafted this entry and I edited it. I set up UptimeRobot myself, it was quick and easy.
- **Testing:**
  - `ng test --watch=false`: **55 tests passed across 11 test files**. `ng build`: passed with no warnings.
  - After the setup, the backend answered in about 0.3 seconds.

### 26 December: gender on new animals
- **Problem:** I tried to add a new animal as staff and couldn't choose its gender. And then I realised that the form had no gender field, so every new animal was saved as male. This is a problem as a staff member will have to constantly edit the animal details to change the gender.
- **Fix:** the form now has a Gender field with Male and Female, like the edit form already had.
- **Where AI helped:**
  - I found the bug. Claude Code added the field and its test, drafted this entry and I edited it.
- **Testing:**
  - The new test chooses Female in the form and checks that Female is what gets saved.
  - `ng test --watch=false`: **56 tests passed across 12 test files**. `ng build`: passed with no warnings.

## 2026-12-27 — Final Bug Fixes Before Submission
- **How the bugs were found:**
  - I asked Claude Code to check the app again and to discover any new bugs. It read the frontend and backend code and found a total of 7 bugs. While testing the calendar myself, I cleared the date, tried to book and only got the message "Failed to create appointment." This is wrong as it should send another message.
- **Calendar fixes:**
  - Clearing the Start Date broke the calendar and half the slots got cut off and disappeared. This shouldn't be the case as it should still show the calendar in its normal state. Pressing the clear button should not break the entire calendar. It showed "NaN-NaN-NaN". It now keeps the last valid date.
  - Booking without a date sent an incomplete request to the server. It now properly shows "Please choose a date first."
  - When the server rejected a keyboard move, the page still said "Moved" next to the rollback message. Now, only the rollback message is visible. Moved should not be there as the appointment has not been moved!
  - If the next user's appointments failed to load, the previous user's appointments stayed on the screen. They are now cleared when the user changes.
- **Store and animal fixes:**
  - Staff couldn't restock a sold-out product, this was because the backend only allowed changes to products marked `AVAILABLE`. Restocking now works properly and makes the product available again.
  - Two quick clicks on +1 Stock only counted once. Stock changes are now saved one after another. For example - If you had 5 items and clicked +1 Stock twice quickly, you got 6 instead of 7. Now you correctly get 7.
  - The forms accepted a negative price or age. This is invalid since the price of an item cannot be negative and the age of an animal cannot be negative. The Save button is now disabled for these values, which means that the user has to enter positive values for the price and age. In addition, the backend refuses them for new products and animals. It also refuses a negative age or stock when an animal or product is edited.
- **Decision:**
  - Stock clicks wait in a queue instead of the button being disabled while saving, so no click is lost. I could have decided to turn the button off while it was saving but this would've created another problem, staff would have to wait after every click. So the clicks wait in line instead, and every single click is counted.
- **DEVLOG corrections:** fixed the date of the 11 December entry, a wrong link and a repeated line.
- **Where AI helped:**
  - Claude Code found the bugs, wrote the fixes and their tests, and drafted this entry. After Claude was done, I edited the devlog and wrote it in my own words.
- **Testing:**
  - Frontend: `ng test --watch=false`: **63 tests passed across 13 test files**. `ng build`: passed with no warnings.
  - Backend: **13 tests passed**, run against an in-memory database.
- **Live check:** after I redeployed the backend on Render, the live server refused a product with a negative price.

### 27 December: Happy faces for adopted pets
- **What changed:** adopted pets used the same images as available ones, with only a heart badge added. All 15 species now have second images with closed, smiling eyes, which are shown once the pet is adopted. The heart badge stays.
- **Where AI helped:**
  - I generated the new smiling pictures with ChatGPT by using the normal images as sources.
  - Claude Code removed the coloured specks around the edges, shrank the pictures to WebP files of about 13 to 26 KB each, updated the pet avatar component and its test, and helped draft this entry. After it was done, I edited the text and put it into my own words.
- **Testing:**
  - The avatar test now checks that an adopted pet gets the happy picture and the heart badge. This is important so that it is accurate and consistent.
  - `ng test --watch=false`: **63 tests passed across 13 test files**. `ng build`: passed with no warnings.

### 27 December: Closing time and a smaller calendar component
- **Why:** these were open suggestions in the professor's report.
- **Closing time:** a 90-minute `GROOMING` appointment could start at 16:00 and run until 17:30. Now every appointment has to finish by 17:00, so the last grooming slot in the calendar is 15:00. The rule applies to booking, moving, and booking a meet-and-greet from an animal's page. This is a fix that needed to be implemented so that the calendar is consistent and now staff can close at the appropriate time.
- **Calendar split:** the calendar component had about 480 lines. It was the largest file in the entire project, which made it hard to read and change. The booking form and the week/day grid are now separate components, and the main one has about 100 lines.
- **File name:** renamed `calendarStateService.ts` to `calendar-state.service.ts` so it matches its test file. This is done for consistency.
- **Backend check:** at first only the frontend checked the closing time. Now the backend also refuses appointments that are in the past or don't fit between 9:00 and 17:00. The backend and the frontend need to align so that there are no gaps.
- **Wrong error code:** asking the backend for something that doesn't exist, like an animal with a made-up number, gave a server error (500). Now it gives not found (404) which is correct.
- **Where AI helped:**
  - Claude Code made these changes and their tests, and drafted this entry. I edited it after it was done.
- **Testing:**
  - New tests cover closing time in the calendar, the booking form and the animal page.
  - `ng test --watch=false`: **68 tests passed across 15 test files**. `ng build`: passed with no warnings.
  - Backend, after adding these checks at the end of the day: **24 tests passed**, run against an in-memory database.

### 27 December: Password hashing
- **Problem:** the backend stored passwords as plain text, so anyone who could see the database could read them. This is a problem as anyone could access all the accounts since they are readable.
- **Fix:** passwords are now stored as BCrypt hashes when someone registers or staff add a customer. Older passwords are hashed when the server starts, so everyone can still sign in with the same password. The database only has the hashed text like `$2a$10$N9qo8uLO...` and never the real password. So now when someone accesses the database, they will only see the hashed text instead of the plain text, essentially making the passwords unreadable. Registering with an empty password is refused.
- **Decision:** I only added Spring's small password library and not all of Spring Security, because the app already has its own JWT filter.
- **Live check:** I backed up the live Render database first, because the old version can't read the new passwords. After the change was deployed on Render, both demo accounts could still sign in with the same passwords.
- **Where AI helped:**
  - Claude Code wrote the change and its tests, and drafted this entry. I edited it after it was done!
- **Testing:**
  - The tests check that older accounts can still sign in, that wrong passwords are refused, and that new accounts are saved with a hash.
  - Backend: **18 tests passed**, run against an in-memory database.

### 27 December: Moving the database to Neon
- **Problem:** the free PostgreSQL database on Render expires on 12 January 2027. After that the live app would stop working, maybe before the grades are out. This is a problem as the data will not be shown and therefore testing will be impossible to do. The professor won't be able to grade my app.
- **Fix:** I moved the database to Neon, whose free plan doesn't expire after 30 days. I backed up the Render database with pgAdmin first, then I restored it into Neon, and changed the database settings of the backend on Render so that they now contain the details of the Neon Server. No code had to change during this process.
- **Problem during the restore:** pgAdmin showed the restore as failed, which confused me. The errors were only about the owner of the tables, because the Render database user doesn't exist on Neon. All the tables and data were copied, I checked this and saw that all of the tables were there.
- **Decision:** the free plan has a monthly limit on how long the database can be awake. I set the backend to close its database connections when nobody is using the app, so the database can go to sleep. This was done using a new environment variable (which I added on Render): `SPRING_DATASOURCE_HIKARI_MINIMUMIDLE = 0`.
  - The backend keeps some connections to the database open so that it can answer quickly. A tool called HikariCP, which comes with Spring Boot, manages them.
  - Normally it would keep 10 connections open all the time, even when nobody is actually using the app. With this variable set to 0, it's allowed to close all of them when they're not needed.
- **Where AI helped:**
  - Claude Code suggested the steps and settings, read the pgAdmin logs, checked the live backend and drafted this entry, after Claude was done I edited this entry and wrote it in my own words. I set up Neon, did the backup and restore of the Render database, and changed the settings on Render to reflect the new changes.
- **Testing:**
  - A query on Neon showed 3 open connections from the backend.
  - On the live backend, both demo accounts could sign in, and the animals, products, orders, appointments and audit log loaded with the same data as before.

### 27 December: Restored low stock indicator
- **Problem:** after checking the commit history for the 5 separate store/order/analytics commits (`81c75c1` store category filter, `77b263c` cart quantity steppers, `747fd3f` expandable order items, and `c0a1738` analytics KPI cards and CSS bar chart), the low stock indicator (`Only X left!` badge when `0 < quantity <= 3`) was missing from `store.html` and `styles.scss`. So it was added using AntiGravity.
- **Fix:** restored the `.low-stock-pill` badge in `src/app/features/store/store/store.html` and its CSS in `src/styles.scss` as its own commit so the store UI matches the devlog and shows low-stock warnings clearly.
- **Testing:**
  - `npm run build`: passed with **0 errors, 0 warnings** (`309.66 kB` initial bundle).
  - `npm test -- --watch=false`: **68 tests passed across 15 test files**.

