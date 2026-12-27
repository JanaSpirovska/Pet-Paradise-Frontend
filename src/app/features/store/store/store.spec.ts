import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from '../../../core/services/authService';
import { environment } from '../../../../environments/environment';
import { StoreComponent } from './store';

describe('StoreComponent staff controls', () => {
  const ball = { id: 9, name: 'Ball', description: 'Red', category: 'TOY', price: 5, quantity: 5, productStatus: 'AVAILABLE' };
  const url = `${environment.apiUrl}/products/9`;
  let fixture: ComponentFixture<StoreComponent>;
  let page: HTMLElement;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    localStorage.clear();
    TestBed.configureTestingModule({
      imports: [StoreComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    httpMock = TestBed.inject(HttpTestingController);
    TestBed.inject(AuthService).login('staff@petparadise.com', 'staff123').subscribe();
    httpMock
      .expectOne(`${environment.apiUrl}/api/auth/login`)
      .flush({ token: 'jwt-token', role: 'STAFF', customerId: 1, name: 'Elena' });

    fixture = TestBed.createComponent(StoreComponent);
    page = fixture.nativeElement;
    fixture.detectChanges();
    httpMock
      .expectOne((req) => req.url === `${environment.apiUrl}/products/products`)
      .flush({ content: [ball], totalElements: 1, totalPages: 1, number: 0, size: 50 });
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  const clickPlusTwice = (): void => {
    const plus = page.querySelectorAll<HTMLButtonElement>('.staff-controls button')[1];
    plus.click();
    plus.click();
  };

  it('counts both of two quick stock clicks', () => {
    clickPlusTwice();

    const first = httpMock.expectOne(url);
    expect(first.request.body.quantity).toBe(6);
    first.flush({ ...ball, quantity: 6 });

    const second = httpMock.expectOne(url);
    expect(second.request.body.quantity).toBe(7);
    second.flush({ ...ball, quantity: 7 });

    expect(fixture.componentInstance.products()[0].quantity).toBe(7);
  });

  it('still saves the second click when the first one fails', () => {
    clickPlusTwice();

    httpMock.expectOne(url).flush({}, { status: 500, statusText: 'Server Error' });
    const second = httpMock.expectOne(url);
    expect(second.request.body.quantity).toBe(6);
    second.flush({ ...ball, quantity: 6 });

    expect(fixture.componentInstance.products()[0].quantity).toBe(6);
  });

  it('does not let staff save a product with a negative price', async () => {
    fixture.componentInstance.showAddProduct.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    const fill = (selector: string, value: string): void => {
      const field = page.querySelector<HTMLInputElement>(selector)!;
      field.value = value;
      field.dispatchEvent(new Event('input'));
      fixture.detectChanges();
    };
    const saveButton = page.querySelector<HTMLButtonElement>('.add-product-form button[type="submit"]')!;

    fill('#prod-name', 'Rope');
    fill('#prod-desc', 'Strong');
    fill('#prod-price', '-5');
    expect(saveButton.disabled).toBe(true);

    fill('#prod-price', '5');
    expect(saveButton.disabled).toBe(false);
  });
});
