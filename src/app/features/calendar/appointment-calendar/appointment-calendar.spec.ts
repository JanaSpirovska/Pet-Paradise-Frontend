import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { provideRouter } from '@angular/router';
import { AppointmentCalendarComponent } from './appointment-calendar';
import { CalendarAppointment, CalendarStateService } from '../../../core/services/calendarStateService';
import { environment } from '../../../../environments/environment';

describe('AppointmentCalendarComponent keyboard rescheduling', () => {
  let httpMock: HttpTestingController;
  let calendar: CalendarStateService;

  const staffSession = {
    token: 'test-token',
    customerId: 1,
    name: 'Staff User',
    role: 'STAFF' as const
  };

  const adopterSession = {
    token: 'adopter-token',
    customerId: 2,
    name: 'Marko',
    role: 'ADOPTER' as const
  };

  const baseAppointments: CalendarAppointment[] = [
    {
      id: 101,
      timeOfAppointment: '2026-12-15T10:00:00',
      appointmentType: 'VET',
      customer: { id: 2, name: 'Marko' }
    },
    {
      id: 102,
      timeOfAppointment: '2026-12-15T12:00:00',
      appointmentType: 'GROOMING',
      customer: { id: 3, name: 'Ana' }
    }
  ];

  beforeEach(() => {
    localStorage.clear();
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
  });

  function setupFixture(isStaff: boolean) {
    localStorage.setItem(
      'pet_paradise_session',
      JSON.stringify(isStaff ? staffSession : adopterSession)
    );
    TestBed.configureTestingModule({
      imports: [AppointmentCalendarComponent],
      providers: [provideHttpClient(), provideHttpClientTesting(), provideRouter([])]
    });
    httpMock = TestBed.inject(HttpTestingController);
    calendar = TestBed.inject(CalendarStateService);

    const fixture = TestBed.createComponent(AppointmentCalendarComponent);
    fixture.detectChanges();

    if (isStaff) {
      const req = httpMock.expectOne(`${environment.apiUrl}/appointments/appointments?size=100`);
      req.flush({ content: baseAppointments.map((a) => ({ ...a })) });
    } else {
      const req = httpMock.expectOne(`${environment.apiUrl}/appointments/my`);
      req.flush(baseAppointments.map((a) => ({ ...a })));
    }
    fixture.detectChanges();
    return fixture;
  }

  function dispatchKey(el: HTMLElement, key: string): void {
    el.dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true }));
  }

  it('previews a slot with Arrow keys and confirms with Enter while keeping focus', async () => {
    const fixture = setupFixture(true);
    const card = fixture.nativeElement.querySelector('[data-appt-id="101"]') as HTMLElement;
    expect(card).toBeTruthy();

    card.focus();
    dispatchKey(card, 'Enter');
    fixture.detectChanges();

    expect(fixture.componentInstance.keyboardAppt()?.id).toBe(101);
    expect(fixture.componentInstance.keyboardTargetSlotIso()).toBe('2026-12-15T10:00:00');

    // Move target 1 hour later -> 11:00 (no HTTP call yet)
    dispatchKey(card, 'ArrowDown');
    fixture.detectChanges();
    expect(fixture.componentInstance.keyboardTargetSlotIso()).toBe('2026-12-15T11:00:00');
    httpMock.expectNone(`${environment.apiUrl}/appointments/101`);

    // Target cell shows preview highlight
    const targetCell = fixture.nativeElement.querySelector('[data-slot="2026-12-15T11:00:00"]') as HTMLElement;
    expect(targetCell.classList.contains('slot-hover')).toBe(true);

    // Press Enter to commit move
    dispatchKey(card, 'Enter');
    fixture.detectChanges();

    const putReq = httpMock.expectOne(`${environment.apiUrl}/appointments/101`);
    expect(putReq.request.method).toBe('PUT');
    expect(putReq.request.body.timeOfAppointment).toBe('2026-12-15T11:00:00');
    putReq.flush({
      id: 101,
      timeOfAppointment: '2026-12-15T11:00:00',
      appointmentType: 'VET',
      customer: { id: 2, name: 'Marko' }
    });
    await fixture.whenStable();
    fixture.detectChanges();

    expect(calendar.appointments().find((a) => a.id === 101)?.timeOfAppointment).toBe('2026-12-15T11:00:00');
    expect(fixture.componentInstance.keyboardAppt()).toBeNull();
    const movedCard = fixture.nativeElement.querySelector('[data-appt-id="101"]') as HTMLElement;
    expect(document.activeElement).toBe(movedCard);
  });

  it('starts preview mode on direct Arrow key and cancels cleanly with Escape', () => {
    const fixture = setupFixture(true);
    const card = fixture.nativeElement.querySelector('[data-appt-id="101"]') as HTMLElement;

    dispatchKey(card, 'ArrowRight');
    fixture.detectChanges();
    expect(fixture.componentInstance.keyboardTargetSlotIso()).toBe('2026-12-16T10:00:00');
    httpMock.expectNone(`${environment.apiUrl}/appointments/101`);

    dispatchKey(card, 'Escape');
    fixture.detectChanges();
    expect(fixture.componentInstance.keyboardAppt()).toBeNull();
    expect(calendar.appointments().find((a) => a.id === 101)?.timeOfAppointment).toBe('2026-12-15T10:00:00');
  });

  it('blocks confirming a conflicting slot and keeps the user in move mode', () => {
    const fixture = setupFixture(true);
    const card = fixture.nativeElement.querySelector('[data-appt-id="101"]') as HTMLElement;

    dispatchKey(card, 'ArrowDown'); // 11:00
    dispatchKey(card, 'ArrowDown'); // 12:00 (overlaps appt 102)
    fixture.detectChanges();

    const conflictCell = fixture.nativeElement.querySelector('[data-slot="2026-12-15T12:00:00"]') as HTMLElement;
    expect(conflictCell.classList.contains('slot-conflict')).toBe(true);

    dispatchKey(card, 'Enter');
    fixture.detectChanges();

    httpMock.expectNone(`${environment.apiUrl}/appointments/101`);
    expect(fixture.componentInstance.keyboardAppt()?.id).toBe(101);
    expect(fixture.componentInstance.keyboardStatusMessage()).toContain('Conflict');
  });

  it('prevents adopters from moving another customer appointment with keyboard', () => {
    const fixture = setupFixture(false);
    const otherCard = fixture.nativeElement.querySelector('[data-appt-id="102"]') as HTMLElement;

    dispatchKey(otherCard, 'Enter');
    fixture.detectChanges();
    expect(fixture.componentInstance.keyboardAppt()).toBeNull();

    dispatchKey(otherCard, 'ArrowDown');
    fixture.detectChanges();
    expect(fixture.componentInstance.keyboardAppt()).toBeNull();
    httpMock.expectNone(`${environment.apiUrl}/appointments/102`);
  });

  it('ignores keydown events coming from child action buttons', () => {
    const fixture = setupFixture(true);
    const cancelBtn = fixture.nativeElement.querySelector('[data-appt-id="101"] .btn-cancel') as HTMLButtonElement;

    dispatchKey(cancelBtn, 'Enter');
    fixture.detectChanges();

    expect(fixture.componentInstance.keyboardAppt()).toBeNull();
  });

  it('shifts anchor date when keyboard preview moves past the visible week edge', () => {
    const fixture = setupFixture(true);
    const card = fixture.nativeElement.querySelector('[data-appt-id="101"]') as HTMLElement;

    dispatchKey(card, 'ArrowLeft'); // 2026-12-14 (before anchorDate 2026-12-15)
    fixture.detectChanges();

    expect(fixture.componentInstance.keyboardTargetSlotIso()).toBe('2026-12-14T10:00:00');
    expect(fixture.componentInstance.anchorDate()).toBe('2026-12-14');
  });
});
