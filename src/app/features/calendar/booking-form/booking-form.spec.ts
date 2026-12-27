import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from '../../../core/services/authService';
import { CalendarStateService } from '../../../core/services/calendar-state.service';
import { environment } from '../../../../environments/environment';
import { BookingFormComponent } from './booking-form';

describe('BookingFormComponent', () => {
  const url = `${environment.apiUrl}/appointments/appointments`;
  let fixture: ComponentFixture<BookingFormComponent>;
  let component: BookingFormComponent;
  let calendar: CalendarStateService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 28, 12)); // Monday noon
    TestBed.configureTestingModule({
      imports: [BookingFormComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    httpMock = TestBed.inject(HttpTestingController);
    calendar = TestBed.inject(CalendarStateService);
    TestBed.inject(AuthService).login('marko@example.com', 'marko123').subscribe();
    httpMock
      .expectOne(`${environment.apiUrl}/api/auth/login`)
      .flush({ token: 'jwt-token', role: 'ADOPTER', customerId: 2, name: 'Marko' });

    fixture = TestBed.createComponent(BookingFormComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('date', '2026-12-28');
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    vi.useRealTimers();
  });

  it('sends the chosen date, time and service', () => {
    fixture.detectChanges();
    component.hour = 14;
    component.type = 'GROOMING';

    (fixture.nativeElement as HTMLElement).querySelector<HTMLButtonElement>('.btn-primary')!.click();

    const request = httpMock.expectOne(url);
    expect(request.request.body).toEqual({
      timeOfAppointment: '2026-12-28T14:00:00',
      appointmentType: 'GROOMING',
      customer: { id: 2 }
    });
    request.flush({ id: 1, timeOfAppointment: '2026-12-28T14:00:00', appointmentType: 'GROOMING' });
    expect(calendar.bannerMessage()).toBe('Appointment booked successfully.');
  });

  it('asks for a date instead of sending a booking without one', () => {
    component.date.set('');

    component.onBook();

    httpMock.expectNone(url);
    expect(calendar.bannerMessage()).toBe('Please choose a date first.');
  });

  it('blocks booking a time that has already passed', () => {
    component.hour = 11;

    component.onBook();

    httpMock.expectNone(url);
    expect(calendar.bannerMessage()).toContain('already passed');
  });

  it('blocks a grooming that would run past closing time but allows a vet visit', () => {
    component.hour = 16;
    component.type = 'GROOMING';
    component.onBook();
    httpMock.expectNone(url);
    expect(calendar.bannerMessage()).toContain('past closing time (17:00)');

    component.type = 'VET';
    component.onBook();
    httpMock.expectOne(url).flush({ id: 2, timeOfAppointment: '2026-12-28T16:00:00', appointmentType: 'VET' });
  });
});
