import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { StoreService } from './storeService';
import { AuthService } from './authService';
import { Product } from '../models/pet-paradise.models';
import { environment } from '../../../environments/environment';

describe('StoreService', () => {
  let service: StoreService;
  let authService: AuthService;
  let httpMock: HttpTestingController;

  const sampleProduct: Product = {
    id: 5,
    name: 'Rope Toy',
    description: 'Durable dog toy',
    category: 'TOY',
    price: 12.0,
    quantity: 2,
    status: 'AVAILABLE'
  };

  beforeEach(() => {
    localStorage.clear();
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(StoreService);
    authService = TestBed.inject(AuthService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  it('caps cart quantity at available product stock', () => {
    service.addToCart(sampleProduct);
    service.addToCart(sampleProduct);
    service.addToCart(sampleProduct); // Exceeds stock of 2

    expect(service.totalItems()).toBe(2);
    expect(service.totalPrice()).toBe(24.0);
  });

  it('ignores out-of-stock or deleted products when adding to cart', () => {
    service.addToCart({ ...sampleProduct, quantity: 0, status: 'OUT_OF_STOCK' });
    service.addToCart({ ...sampleProduct, status: 'DELETED' });

    expect(service.cart().length).toBe(0);
  });

  it('empties the cart on logout so the next user does not inherit it', () => {
    const login = () => {
      authService.login('marko@example.com', 'marko123').subscribe();
      httpMock
        .expectOne(`${environment.apiUrl}/api/auth/login`)
        .flush({ token: 'jwt-token', role: 'ADOPTER', customerId: 2, name: 'Marko' });
    };

    login();
    service.addToCart(sampleProduct);
    expect(service.totalItems()).toBe(1);

    authService.logout();
    login();

    expect(service.cart()).toEqual([]);
  });

  it('sends customerId query param on placeOrder and clears cart on success', () => {
    authService.login('marko@example.com', 'marko123').subscribe();
    const loginReq = httpMock.expectOne(`${environment.apiUrl}/api/auth/login`);
    loginReq.flush({ token: 'jwt-token', role: 'ADOPTER', customerId: 2, name: 'Marko' });

    service.addToCart(sampleProduct);

    let completed = false;
    service.placeOrder().subscribe(() => {
      completed = true;
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/orders?customerId=2`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ 5: 1 });
    req.flush({ id: 99, status: 'PENDING', orderDate: '2026-12-23T10:00:00' });

    expect(completed).toBe(true);
    expect(service.cart().length).toBe(0);
  });
});
