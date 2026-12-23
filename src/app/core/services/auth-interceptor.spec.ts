import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { authInterceptor } from '../interceptors/auth-interceptor';
import { AuthService } from '../services/authService';
import { environment } from '../../../environments/environment';

describe('authInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let authService: AuthService;
  let router: Router;

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('attaches Bearer token to requests targeting own API', () => {
    localStorage.setItem('pp_token', 'test-jwt-123');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);

    http.get(`${environment.apiUrl}/animals/animals`).subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}/animals/animals`);
    expect(req.request.headers.get('Authorization')).toBe('Bearer test-jwt-123');
    req.flush({ content: [] });
  });

  it('never sends the Bearer token to third-party domains', () => {
    localStorage.setItem('pp_token', 'secret-token');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);

    http.get('https://example.com').subscribe();
    const req = httpMock.expectOne('https://example.com');
    expect(req.request.headers.has('Authorization')).toBe(false);
    req.flush({});
  });

  it('logs out and redirects to /login on 401 from own API', () => {
    localStorage.setItem('pp_token', 'expired-token');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);
    router = TestBed.inject(Router);

    let navTarget: unknown;
    router.navigate = ((commands: unknown[]) => {
      navTarget = commands;
      return Promise.resolve(true);
    }) as typeof router.navigate;

    http.get(`${environment.apiUrl}/orders`).subscribe({ error: () => {} });
    const req = httpMock.expectOne(`${environment.apiUrl}/orders`);
    req.flush({}, { status: 401, statusText: 'Unauthorized' });

    expect(authService.token()).toBeNull();
    expect(navTarget).toEqual(['/login']);
  });

  it('sets global error without logging out on 403 Forbidden', () => {
    localStorage.setItem('pp_token', 'adopter-token');
    TestBed.resetTestingModule();
    TestBed.configureTestingModule({
      providers: [
        provideRouter([]),
        provideHttpClient(withInterceptors([authInterceptor])),
        provideHttpClientTesting()
      ]
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);

    http.get(`${environment.apiUrl}/report/adoptions-by-breed`).subscribe({ error: () => {} });
    const req = httpMock.expectOne(`${environment.apiUrl}/report/adoptions-by-breed`);
    req.flush({}, { status: 403, statusText: 'Forbidden' });

    expect(authService.token()).toBe('adopter-token');
    expect(authService.globalError()).toContain('Access denied');
  });
});
