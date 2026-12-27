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

  it('1. loads adopter appointments and enters keyboard move mode on Enter', () => {
    const fixture = TestBed.createComponent(AppointmentCalendarComponent);
    const component = fixture.componentInstance;
    component.anchorDate.set('2026-12-23');
    fixture.detectChanges();

    const loadReq = httpMock.expectOne(`${environment.apiUrl}/appointments/my`);
    loadReq.flush([
      {
        id: 101,
        timeOfAppointment: '2026-12-23T10:00:00',
        appointmentType: 'VET',
        customerId: 2
      }
    ]);
    fixture.detectChanges();

    const card = fixture.nativeElement.querySelector('[data-appt-id="101"]') as HTMLElement;
    expect(card).toBeTruthy();

    card.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    fixture.detectChanges();

    expect(component.keyboardAppt()?.id).toBe(101);
    expect(component.keyboardTargetSlotIso()).toBe('2026-12-23T10:00:00');
  });

  it('2. previews next hour with ArrowDown and confirms move on Enter', () => {
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 21, 8));
    const fixture = TestBed.createComponent(AppointmentCalendarComponent);
    const component = fixture.componentInstance;
    component.anchorDate.set('2026-12-23');
    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiUrl}/appointments/my`).flush([
      {
        id: 102,
        timeOfAppointment: '2026-12-23T10:00:00',
        appointmentType: 'VET',
        customerId: 2
      }
    ]);
    fixture.detectChanges();

    const card = fixture.nativeElement.querySelector('[data-appt-id="102"]') as HTMLElement;
    card.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    expect(component.keyboardTargetSlotIso()).toBe('2026-12-23T11:00:00');

    card.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));

    const putReq = httpMock.expectOne(`${environment.apiUrl}/appointments/102`);
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body.timeOfAppointment).toBe('2026-12-23T11:00:00');
    putReq.flush({
      id: 102,
      timeOfAppointment: '2026-12-23T11:00:00',
      appointmentType: 'VET',
      customerId: 2
    });
  });

  it('3. cancels keyboard move mode without calling the backend when Escape is pressed', () => {
    const fixture = TestBed.createComponent(AppointmentCalendarComponent);
    const component = fixture.componentInstance;
    component.anchorDate.set('2026-12-23');
    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiUrl}/appointments/my`).flush([
      {
        id: 103,
        timeOfAppointment: '2026-12-23T10:00:00',
        appointmentType: 'VET',
        customerId: 2
      }
    ]);
    fixture.detectChanges();

    const card = fixture.nativeElement.querySelector('[data-appt-id="103"]') as HTMLElement;
    card.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowDown', bubbles: true }));
    card.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));

    httpMock.expectNone(`${environment.apiUrl}/appointments/103`);
    expect(component.keyboardAppt()).toBeNull();
    expect(component.calendar.appointments()[0].timeOfAppointment).toBe('2026-12-23T10:00:00');
  });

  it('4. shows five weekdays in week view when it opens midweek', () => {
    const component = createOn(new Date(2026, 11, 23, 10)); // Wednesday

    expect(component.visibleDays()).toEqual([
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
      '2026-12-28',
      '2026-12-29'
    ]);
  });

  it('5. defaults the booking date to Monday when opened on a weekend', () => {
    const component = createOn(new Date(2026, 11, 27, 10)); // Sunday

    expect(component.newDate).toBe('2026-12-28');
  });

  it('6. skips the weekend with Prev and Next in day view', () => {
    const component = createOn(new Date(2026, 11, 25, 10)); // Friday
    component.viewMode.set('day');

    component.shiftRange(1);
    expect(component.visibleDays()).toEqual(['2026-12-28']);

    component.shiftRange(-1);
    expect(component.visibleDays()).toEqual(['2026-12-25']);
  });

  it('7. moves a Friday appointment to Monday with ArrowRight and keeps the target visible', () => {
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

    expect(component.keyboardTargetSlotIso()).toBe('2026-12-28T10:00:00');
    expect(component.visibleDays()).toEqual([
      '2026-12-22',
      '2026-12-23',
      '2026-12-24',
      '2026-12-25',
      '2026-12-28'
    ]);
  });

  it('8. marks the next slot as busy while a 90-minute grooming is still running', () => {
    const fixture = TestBed.createComponent(AppointmentCalendarComponent);
    fixture.componentInstance.anchorDate.set('2026-12-28');
    fixture.detectChanges();

    httpMock.expectOne(`${environment.apiUrl}/appointments/my`).flush([
      {
        id: 105,
        timeOfAppointment: '2026-12-28T09:00:00',
        appointmentType: 'GROOMING',
        customerId: 2
      }
    ]);
    fixture.detectChanges();

    const slotText = (time: string): string =>
      fixture.nativeElement.querySelector(`[data-slot="2026-12-28T${time}:00"]`).textContent;
    expect(slotText('09:00')).not.toContain('Busy');
    expect(slotText('10:00')).toContain('Busy until 10:30');
    expect(slotText('11:00')).not.toContain('Busy');
  });

  it('9. blocks booking a time that has already passed', () => {
    const component = createOn(new Date(2026, 11, 28, 12)); // Monday noon
    component.newDate = '2026-12-28';
    component.newHour = 11;

    component.onBookAppointment();

    httpMock.expectNone(`${environment.apiUrl}/appointments/appointments`);
    expect(component.calendar.bannerMessage()).toContain('already passed');
  });

  it('10. blocks moving an appointment into the past by keyboard, button or drop', () => {
    const component = createOn(new Date(2026, 11, 28, 12)); // Monday noon
    const appt: CalendarAppointment = {
      id: 106,
      timeOfAppointment: '2026-12-28T13:00:00',
      appointmentType: 'VET',
      customerId: 2
    };
    component.calendar.appointments.set([appt]);

    component.startKeyboardMove(appt);
    component.keyboardTargetSlotIso.set('2026-12-28T11:00:00');
    component.confirmKeyboardMove();
    expect(component.keyboardStatusMessage()).toContain('already passed');
    expect(component.isSlotConflict('2026-12-28T11:00:00')).toBe(true);

    component.shiftAppointment(appt, 0, -1);
    expect(component.keyboardStatusMessage()).toContain('already passed');

    component.draggedAppt.set(appt);
    component.onDrop(new Event('drop') as DragEvent, '2026-12-28T11:00:00');
    expect(component.calendar.bannerMessage()).toContain('already passed');

    httpMock.expectNone(`${environment.apiUrl}/appointments/106`);
    expect(component.calendar.appointments()[0].timeOfAppointment).toBe('2026-12-28T13:00:00');
  });

  it('11. shows the client name and a readable service name on the card', () => {
    const fixture = TestBed.createComponent(AppointmentCalendarComponent);
    fixture.componentInstance.anchorDate.set('2026-12-28');
    fixture.detectChanges();
    httpMock.expectOne(`${environment.apiUrl}/appointments/my`).flush([
      {
        id: 107,
        timeOfAppointment: '2026-12-28T10:00:00',
        appointmentType: 'MEET_AND_GREET',
        customer: { id: 2, name: 'Marko Adopter' }
      },
      { id: 108, timeOfAppointment: '2026-12-29T10:00:00', appointmentType: 'VET', customer: { id: 2 } }
    ]);
    fixture.detectChanges();

    const cardText = (id: number): string =>
      (fixture.nativeElement as HTMLElement).querySelector(`[data-appt-id="${id}"]`)!.textContent!;
    expect(cardText(107)).toContain('Meet & Greet');
    expect(cardText(107)).toContain('Marko Adopter');
    expect(cardText(108)).toContain('Vet Checkup');
    expect(cardText(108)).toContain('Marko');
  });

  it('12. shows an empty message only when the visible days have no appointments', () => {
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

  it('13. keeps the last valid week when the start date is cleared', async () => {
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

  it('14. asks for a date instead of sending a booking without one', () => {
    const component = createOn(new Date(2026, 11, 28, 8));
    component.newDate = '';

    component.onBookAppointment();

    httpMock.expectNone(`${environment.apiUrl}/appointments/appointments`);
    expect(component.calendar.bannerMessage()).toBe('Please choose a date first.');
  });

  it('15. shows only the rollback message when the server rejects a keyboard move', () => {
    const component = createOn(new Date(2026, 11, 28, 8));
    const appt: CalendarAppointment = {
      id: 110,
      timeOfAppointment: '2026-12-29T10:00:00',
      appointmentType: 'VET',
      customerId: 2
    };
    component.calendar.appointments.set([appt]);

    component.startKeyboardMove(appt);
    component.keyboardTargetSlotIso.set('2026-12-29T11:00:00');
    component.confirmKeyboardMove();
    httpMock
      .expectOne(`${environment.apiUrl}/appointments/110`)
      .flush({}, { status: 409, statusText: 'Conflict' });

    expect(component.keyboardStatusMessage()).toBeNull();
    expect(component.calendar.bannerMessage()).toContain('rolled back');
  });

  it('17. refuses to book a grooming that would run past closing time', () => {
    const component = createOn(new Date(2026, 11, 28, 8));
    component.newDate = '2026-12-28';
    component.newHour = 16;
    component.newType = 'GROOMING';

    component.onBookAppointment();
    httpMock.expectNone(`${environment.apiUrl}/appointments/appointments`);
    expect(component.calendar.bannerMessage()).toContain('past closing time (17:00)');

    component.newType = 'VET';
    component.onBookAppointment();
    httpMock.expectOne(`${environment.apiUrl}/appointments/appointments`).flush({
      id: 112,
      timeOfAppointment: '2026-12-28T16:00:00',
      appointmentType: 'VET'
    });
  });

  it('18. refuses to move a grooming past closing time by keyboard, button or drop', () => {
    const component = createOn(new Date(2026, 11, 28, 8));
    const appt: CalendarAppointment = {
      id: 113,
      timeOfAppointment: '2026-12-28T15:00:00',
      appointmentType: 'GROOMING',
      customerId: 2
    };
    component.calendar.appointments.set([appt]);

    component.startKeyboardMove(appt);
    component.keyboardTargetSlotIso.set('2026-12-28T16:00:00');
    expect(component.isSlotConflict('2026-12-28T16:00:00')).toBe(true);
    component.confirmKeyboardMove();
    expect(component.keyboardStatusMessage()).toContain('past closing time');

    component.shiftAppointment(appt, 0, 1);
    expect(component.keyboardStatusMessage()).toContain('past closing time');

    component.draggedAppt.set(appt);
    component.onDrop(new Event('drop') as DragEvent, '2026-12-28T16:00:00');
    expect(component.calendar.bannerMessage()).toContain('past closing time');

    httpMock.expectNone(`${environment.apiUrl}/appointments/113`);
    expect(component.calendar.appointments()[0].timeOfAppointment).toBe('2026-12-28T15:00:00');
  });

  it('16. does not show the previous user\'s appointments when loading fails', () => {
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
