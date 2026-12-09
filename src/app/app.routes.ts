import { Routes } from '@angular/router';
import { authGuard, staffGuard } from './core/guards/auth.guard';
import { LoginComponent } from './features/auth/login/login';
import { RegisterComponent } from './features/auth/register/register';
import { AppointmentCalendarComponent } from './features/calendar/appointment-calendar/appointment-calendar';
import { AnimalListComponent } from './features/animals/animal-list/animal-list';
import { AnimalDetailComponent } from './features/animals/animal-detail/animal-detail';
import { MatcherComponent } from './features/matcher/matcher/matcher';
import { StoreComponent } from './features/store/store/store';
import { OrdersComponent } from './features/orders/orders/orders';
import { AnalyticsComponent } from './features/analytics/analytics/analytics';

export const routes: Routes = [
  { path: '', redirectTo: 'calendar', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'calendar', component: AppointmentCalendarComponent, canActivate: [authGuard] },
  { path: 'animals', component: AnimalListComponent, canActivate: [authGuard] },
  { path: 'animals/:id', component: AnimalDetailComponent, canActivate: [authGuard] },
  { path: 'matcher', component: MatcherComponent, canActivate: [authGuard] },
  { path: 'store', component: StoreComponent, canActivate: [authGuard] },
  { path: 'orders', component: OrdersComponent, canActivate: [authGuard] },
  { path: 'analytics', component: AnalyticsComponent, canActivate: [authGuard, staffGuard] },
  { path: '**', redirectTo: 'calendar' }
];