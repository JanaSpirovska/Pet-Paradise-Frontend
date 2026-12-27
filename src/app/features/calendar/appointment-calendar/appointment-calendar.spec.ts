import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AppointmentCalendarComponent } from './appointment-calendar';
import { AuthService } from '../../../core/services/authService';
import { CalendarAppointment } from '../../../core/services/calendar-state.service';
import { environment } from '../../../../environments/environment';

describe('AppointmentCalendarComponent', () => {
  let httpMock: HttpTestingController;
  let authService: AuthService;

  beforeEach(async () => {
    localStorage.clear();
    await TestBed.configureTestingModule({
      imports: [AppointmentCalendarComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    }).compileComponents();

    httpMock = TestBed.inject(HttpTestingController);
    authService = TestBed.inject(AuthService);

    authService.login('marko@example.com', 'marko123').subscribe();
    httpMock.expectOne(`${environment.apiUrl}/api/auth/login`).flush({
      token: 'jwt-token',
      role: 'ADOPTER',
      customerId: 2,
      name: 'Marko'
    });
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    vi.useRealTimers();
  });

  const createOn = (date: Date): AppointmentCalendarComponent => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(date);
    return TestBed.createComponent(AppointmentCalendarComponent).componentInstance;
  };

  it('1. shows five weekdays in week view when it opens midweek', () => {
    const component = createOn(new Date(2026, 11, 23, 10)); // Wednesday

    expect(component.visibleDays()).toEqual([
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
      '2026-12-28',
      '2026-12-29'
    ]);
  });

  it('2. defaults the booking date to Monday when opened on a weekend', () => {
    const component = createOn(new Date(2026, 11, 27, 10)); // Sunday

    expect(component.bookingDate()).toBe('2026-12-28');
  });

  it('3. skips the weekend with Prev and Next in day view', () => {
    const component = createOn(new Date(2026, 11, 25, 10)); // Friday
    component.viewMode.set('day');

    component.shiftRange(1);
    expect(component.visibleDays()).toEqual(['2026-12-28']);

    component.shiftRange(-1);
    expect(component.visibleDays()).toEqual(['2026-12-25']);
  });

  it('4. moves a Friday appointment to Monday with ArrowRight and keeps the target visible', () => {
    const fixture = TestBed.createComponent(AppointmentCalendarComponent);
    const component = fixture.componentInstance;
    component.anchorDate.set('2026-12-21');
    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiUrl}/appointments/my`).flush([
      {
        id: 104,
        timeOfAppointment: '2026-12-25T10:00:00',
        appointmentType: 'VET',
        customerId: 2
      }
    ]);
    fixture.detectChanges();

    const card = fixture.nativeElement.querySelector('[data-appt-id="104"]') as HTMLElement;
    card.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));

    expect(component.visibleDays()).toEqual([
      '2026-12-22',
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
      '2026-12-28'
    ]);
  });

  it('5. shows an empty message only when the visible days have no appointments', () => {
    const fixture = TestBed.createComponent(AppointmentCalendarComponent);
    const component = fixture.componentInstance;
    const text = (): string => {
      fixture.detectChanges();
      return (fixture.nativeElement as HTMLElement).textContent!.replace(/\s+/g, ' ');
    };
    component.anchorDate.set('2027-01-04');
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/appointments/my`).flush([
      { id: 109, timeOfAppointment: '2027-01-12T10:00:00', appointmentType: 'VET', customerId: 2 }
    ]);
    expect(text()).toContain('You have no appointments from 4 January to 8 January.');

    component.anchorDate.set('2027-01-11');
    expect(text()).not.toContain('You have no appointments');

    component.viewMode.set('day');
    expect(text()).toContain('You have no appointments on 11 January.');

    component.calendar.errorMessage.set('Could not load');
    expect(text()).not.toContain('You have no appointments');
  });

  it('6. keeps the last valid week when the start date is cleared', async () => {
    const fixture = TestBed.createComponent(AppointmentCalendarComponent);
    fixture.componentInstance.anchorDate.set('2027-01-04');
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/appointments/my`).flush([]);
    await fixture.whenStable();

    const input = (fixture.nativeElement as HTMLElement).querySelector<HTMLInputElement>('#anchor-date')!;
    input.value = '';
    input.dispatchEvent(new Event('input'));
    fixture.detectChanges();
    expect(fixture.componentInstance.visibleDays()[0]).toBe('2027-01-04');

    input.dispatchEvent(new Event('blur'));
    expect(input.value).toBe('2027-01-04');
  });

  it('7. does not show the previous user\'s appointments when loading fails', () => {
    const component = createOn(new Date(2026, 11, 28, 8));
    component.calendar.appointments.set([
      { id: 111, timeOfAppointment: '2026-12-29T10:00:00', appointmentType: 'VET', customerId: 2 }
    ]);

    authService.logout();
    authService.login('ana@example.com', 'ana123').subscribe();
    httpMock.expectOne(`${environment.apiUrl}/api/auth/login`).flush({
      token: 'other-token',
      role: 'ADOPTER',
      customerId: 3,
      name: 'Ana'
    });
    component.calendar.loadAppointments(false);
    httpMock
      .expectOne(`${environment.apiUrl}/appointments/my`)
      .flush({}, { status: 500, statusText: 'Server Error' });

    expect(component.calendar.appointments()).toEqual([]);
  });
});
