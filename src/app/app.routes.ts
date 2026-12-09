import { Routes } from '@angular/router';
import { authGuard } from './core/guards/auth-guard';
import { LoginComponent } from './features/auth/login/login';
import { RegisterComponent } from './features/auth/register/register';
import { AppointmentCalendarComponent } from './features/calendar/appointment-calendar/appointment-calendar';
import { AnimalListComponent } from './features/animals/animal-list/animal-list';
import { AnalyticsComponent } from './features/analytics/analytics/analytics';


export const routes: Routes = [
  { path: '', redirectTo: 'calendar', pathMatch: 'full' },
  { path: 'login', component: LoginComponent },
  { path: 'register', component: RegisterComponent },
  { path: 'calendar', component: AppointmentCalendarComponent, canActivate: [authGuard] },
  { path: 'animals', component: AnimalListComponent, canActivate: [authGuard] },
  { path: 'analytics', component: AnalyticsComponent, canActivate: [authGuard] },
  { path: '**', redirectTo: 'calendar' }
];