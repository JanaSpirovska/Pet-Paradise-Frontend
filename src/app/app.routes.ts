import { Routes } from '@angular/router';
import { authGuard, staffGuard } from './core/guards/auth-guard';

export const routes: Routes = [
  { path: '', redirectTo: 'calendar', pathMatch: 'full' },
  {
    path: 'login',
    loadComponent: () =>
      import('./features/auth/login/login').then((m) => m.LoginComponent)
  },
  {
    path: 'register',
    loadComponent: () =>
      import('./features/auth/register/register').then((m) => m.RegisterComponent)
  },
  {
    path: 'calendar',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/calendar/appointment-calendar/appointment-calendar').then((m) => m.AppointmentCalendarComponent)
  },
  {
    path: 'animals',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/animals/animal-list/animal-list').then((m) => m.AnimalListComponent)
  },
  {
    path: 'animals/:id',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/animals/animal-detail/animal-detail').then((m) => m.AnimalDetailComponent)
  },
  {
    path: 'matcher',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/matcher/matcher/matcher').then((m) => m.MatcherComponent)
  },
  {
    path: 'store',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/store/store/store').then((m) => m.StoreComponent)
  },
  {
    path: 'orders',
    canActivate: [authGuard],
    loadComponent: () =>
      import('./features/orders/orders/orders').then((m) => m.OrdersComponent)
  },
  {
    path: 'analytics',
    canActivate: [authGuard, staffGuard],
    loadComponent: () =>
      import('./features/analytics/analytics/analytics').then((m) => m.AnalyticsComponent)
  },
  { path: '**', redirectTo: 'calendar' }
];