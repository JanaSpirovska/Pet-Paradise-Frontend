import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { StoreService } from './storeService';
import { Product } from '../models/pet-paradise.models';
import { environment } from '../../../environments/environment';

describe('StoreService', () => {
  let service: StoreService;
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
    localStorage.setItem('pp_customer_id', '2');
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(StoreService);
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

  it('sends customerId query param on placeOrder and clears cart on success', () => {
    service.addToCart(sampleProduct);

    let placed = false;
    service.placeOrder().subscribe(() => {
      placed = true;
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/orders?customerId=2`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ 5: 1 });
    req.flush('');

    expect(placed).toBe(true);
    expect(service.cart().length).toBe(0);
  });
});
