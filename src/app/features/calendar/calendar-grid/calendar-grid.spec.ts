import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AuthService } from '../../../core/services/authService';
import { CalendarAppointment, CalendarStateService } from '../../../core/services/calendar-state.service';
import { environment } from '../../../../environments/environment';
import { CalendarGridComponent } from './calendar-grid';

describe('CalendarGridComponent', () => {
  let fixture: ComponentFixture<CalendarGridComponent>;
  let component: CalendarGridComponent;
  let calendar: CalendarStateService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    localStorage.clear();
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date(2026, 11, 28, 8)); // Monday, before opening
    TestBed.configureTestingModule({
      imports: [CalendarGridComponent],
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    httpMock = TestBed.inject(HttpTestingController);
    calendar = TestBed.inject(CalendarStateService);
    TestBed.inject(AuthService).login('marko@example.com', 'marko123').subscribe();
    httpMock
      .expectOne(`${environment.apiUrl}/api/auth/login`)
      .flush({ token: 'jwt-token', role: 'ADOPTER', customerId: 2, name: 'Marko' });

    fixture = TestBed.createComponent(CalendarGridComponent);
    component = fixture.componentInstance;
    fixture.componentRef.setInput('days', ['2026-12-28', '2026-12-29']);
  });

  afterEach(() => {
    httpMock.verify();
    localStorage.clear();
    vi.useRealTimers();
  });

  const show = (...appointments: CalendarAppointment[]): void => {
    calendar.appointments.set(appointments);
    fixture.detectChanges();
  };
  const find = (selector: string): HTMLElement =>
    (fixture.nativeElement as HTMLElement).querySelector<HTMLElement>(selector)!;
  const press = (key: string): void => {
    find('[data-appt-id="101"]').dispatchEvent(new KeyboardEvent('keydown', { key, bubbles: true }));
    fixture.detectChanges();
  };
  const vetAtTen: CalendarAppointment = {
    id: 101,
    timeOfAppointment: '2026-12-28T10:00:00',
    appointmentType: 'VET',
    customerId: 2
  };

  it('starts a keyboard move on Enter', () => {
    show(vetAtTen);

    press('Enter');

    expect(component.movingAppt()?.id).toBe(101);
    expect(component.targetSlotIso()).toBe('2026-12-28T10:00:00');
  });

  it('previews the next hour with ArrowDown and confirms the move on Enter', () => {
    show(vetAtTen);

    press('ArrowDown');
    expect(component.targetSlotIso()).toBe('2026-12-28T11:00:00');
    press('Enter');

    const request = httpMock.expectOne(`${environment.apiUrl}/appointments/101`);
    expect(request.request.method).toBe('PUT');
    expect(request.request.body.timeOfAppointment).toBe('2026-12-28T11:00:00');
    request.flush({ ...vetAtTen, timeOfAppointment: '2026-12-28T11:00:00' });
  });

  it('cancels a keyboard move on Escape without calling the server', () => {
    show(vetAtTen);

    press('ArrowDown');
    press('Escape');

    httpMock.expectNone(`${environment.apiUrl}/appointments/101`);
    expect(component.movingAppt()).toBeNull();
    expect(calendar.appointments()[0].timeOfAppointment).toBe('2026-12-28T10:00:00');
  });

  it('marks the next slot as busy while a 90-minute grooming is still running', () => {
    show({ ...vetAtTen, timeOfAppointment: '2026-12-28T09:00:00', appointmentType: 'GROOMING' });

    const slotText = (time: string): string => find(`[data-slot="2026-12-28T${time}:00"]`).textContent!;
    expect(slotText('09:00')).not.toContain('Busy');
    expect(slotText('10:00')).toContain('Busy until 10:30');
    expect(slotText('11:00')).not.toContain('Busy');
  });

  it('shows the client name and a readable service name on the card', () => {
    show(
      { id: 107, timeOfAppointment: '2026-12-28T10:00:00', appointmentType: 'MEET_AND_GREET', customer: { id: 2, name: 'Marko Adopter' } },
      { id: 108, timeOfAppointment: '2026-12-29T10:00:00', appointmentType: 'VET', customer: { id: 2 } }
    );

    expect(find('[data-appt-id="107"]').textContent).toContain('Meet & Greet');
    expect(find('[data-appt-id="107"]').textContent).toContain('Marko Adopter');
    expect(find('[data-appt-id="108"]').textContent).toContain('Vet Checkup');
    expect(find('[data-appt-id="108"]').textContent).toContain('Marko');
  });

  it('blocks moving an appointment into the past by keyboard, button or drop', () => {
    vi.setSystemTime(new Date(2026, 11, 28, 12));
    const appt: CalendarAppointment = {
      id: 106,
      timeOfAppointment: '2026-12-28T13:00:00',
      appointmentType: 'VET',
      customerId: 2
    };
    calendar.appointments.set([appt]);

    component.startKeyboardMove(appt);
    component.targetSlotIso.set('2026-12-28T11:00:00');
    component.confirmKeyboardMove();
    expect(component.statusMessage()).toContain('already passed');
    expect(component.isSlotConflict('2026-12-28T11:00:00')).toBe(true);

    component.shiftAppointment(appt, 0, -1);
    expect(component.statusMessage()).toContain('already passed');

    component.draggedAppt.set(appt);
    component.onDrop(new Event('drop') as DragEvent, '2026-12-28T11:00:00');
    expect(calendar.bannerMessage()).toContain('already passed');

    httpMock.expectNone(`${environment.apiUrl}/appointments/106`);
    expect(calendar.appointments()[0].timeOfAppointment).toBe('2026-12-28T13:00:00');
  });

  it('shows only the rollback message when the server rejects a keyboard move', () => {
    vi.setSystemTime(new Date(2026, 11, 28, 8));
    const appt: CalendarAppointment = {
      id: 110,
      timeOfAppointment: '2026-12-29T10:00:00',
      appointmentType: 'VET',
      customerId: 2
    };
    calendar.appointments.set([appt]);

    component.startKeyboardMove(appt);
    component.targetSlotIso.set('2026-12-29T11:00:00');
    component.confirmKeyboardMove();
    httpMock
      .expectOne(`${environment.apiUrl}/appointments/110`)
      .flush({}, { status: 409, statusText: 'Conflict' });

    expect(component.statusMessage()).toBeNull();
    expect(calendar.bannerMessage()).toContain('rolled back');
  });

  it('refuses to move a grooming past closing time by keyboard, button or drop', () => {
    vi.setSystemTime(new Date(2026, 11, 28, 8));
    const appt: CalendarAppointment = {
      id: 113,
      timeOfAppointment: '2026-12-28T15:00:00',
      appointmentType: 'GROOMING',
      customerId: 2
    };
    calendar.appointments.set([appt]);

    component.startKeyboardMove(appt);
    component.targetSlotIso.set('2026-12-28T16:00:00');
    expect(component.isSlotConflict('2026-12-28T16:00:00')).toBe(true);
    component.confirmKeyboardMove();
    expect(component.statusMessage()).toContain('past closing time');

    component.shiftAppointment(appt, 0, 1);
    expect(component.statusMessage()).toContain('past closing time');

    component.draggedAppt.set(appt);
    component.onDrop(new Event('drop') as DragEvent, '2026-12-28T16:00:00');
    expect(calendar.bannerMessage()).toContain('past closing time');

    httpMock.expectNone(`${environment.apiUrl}/appointments/113`);
    expect(calendar.appointments()[0].timeOfAppointment).toBe('2026-12-28T15:00:00');
  });
});
