import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { ActivatedRouteSnapshot, provideRouter, Router, RouterStateSnapshot, UrlTree } from '@angular/router';
import { authGuard, staffGuard } from './auth-guard';
import { AuthService } from '../services/authService';
import { environment } from '../../../environments/environment';

describe('Route Guards (authGuard & staffGuard)', () => {
  let authService: AuthService;
  let httpMock: HttpTestingController;
  let router: Router;

  const dummyRoute = {} as ActivatedRouteSnapshot;
  const dummyState = { url: '/analytics' } as RouterStateSnapshot;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(),
        provideHttpClientTesting()
      ]
    });
    authService = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('1. authGuard redirects unauthenticated users to /login', () => {
    const result = TestBed.runInInjectionContext(() => authGuard(dummyRoute, dummyState));
    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/login');
  });

  it('2. authGuard allows signed-in users through', () => {
    authService.login('marko@example.com', 'marko123').subscribe();
    httpMock.expectOne(`${environment.apiUrl}/api/auth/login`).flush({
      token: 'jwt-adopter',
      role: 'ADOPTER',
      customerId: 2,
      name: 'Marko'
    });

    const result = TestBed.runInInjectionContext(() => authGuard(dummyRoute, dummyState));
    expect(result).toBe(true);
  });

  it('3. staffGuard blocks ADOPTER accounts, sets 403 error, and redirects to /calendar', () => {
    authService.login('marko@example.com', 'marko123').subscribe();
    httpMock.expectOne(`${environment.apiUrl}/api/auth/login`).flush({
      token: 'jwt-adopter',
      role: 'ADOPTER',
      customerId: 2,
      name: 'Marko'
    });

    const result = TestBed.runInInjectionContext(() => staffGuard(dummyRoute, dummyState));
    expect(result instanceof UrlTree).toBe(true);
    expect(router.serializeUrl(result as UrlTree)).toBe('/calendar');
    expect(authService.globalError()).toContain('403');
  });

  it('4. staffGuard allows STAFF accounts through', () => {
    authService.login('staff@petparadise.com', 'staff123').subscribe();
    httpMock.expectOne(`${environment.apiUrl}/api/auth/login`).flush({
      token: 'jwt-staff',
      role: 'STAFF',
      customerId: 1,
      name: 'Elena'
    });

    const result = TestBed.runInInjectionContext(() => staffGuard(dummyRoute, dummyState));
    expect(result).toBe(true);
  });
});
