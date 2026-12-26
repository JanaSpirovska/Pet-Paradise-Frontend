import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter, Router } from '@angular/router';
import { RegisterComponent } from './register';
import { environment } from '../../../../environments/environment';

describe('RegisterComponent', () => {
  let fixture: ComponentFixture<RegisterComponent>;
  let httpMock: HttpTestingController;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegisterComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    vi.spyOn(TestBed.inject(Router), 'navigate').mockResolvedValue(true);
    httpMock = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(RegisterComponent);
    fixture.detectChanges();
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('hides role selection and always submits new accounts as adopters', () => {
    const component = fixture.componentInstance;
    component.form = {
      ...component.form,
      name: 'New Customer',
      email: 'new@example.com',
      password: 'password123',
      role: 'STAFF'
    };

    expect(fixture.nativeElement.querySelector('#role')).toBeNull();
    component.onSubmit();

    const request = httpMock.expectOne(`${environment.apiUrl}/api/auth/register`);
    expect(request.request.body.role).toBe('ADOPTER');
    request.flush({
      token: 'adopter-token',
      customerId: 42,
      name: 'New Customer',
      role: 'ADOPTER'
    });
  });
});
