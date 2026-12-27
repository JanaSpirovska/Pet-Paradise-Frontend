import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CalendarStateService } from './calendar-state.service';
import { environment } from '../../../environments/environment';

describe('CalendarStateService', () => {
  let service: CalendarStateService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(CalendarStateService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('1. validates overlap rules using VET (45m) and GROOMING (90m) durations', () => {
    service.appointments.set([
      { id: 1, timeOfAppointment: '2026-12-15T10:00:00', appointmentType: 'GROOMING' }
    ]);

    expect(service.hasOverlap('2026-12-15T11:00:00', 'VET')).toBe(true);
    expect(service.hasOverlap('2026-12-15T11:30:00', 'VET')).toBe(false);
  });

  it('2. uses a 30-minute duration for meet-and-greet appointments', () => {
    service.appointments.set([
      { id: 2, timeOfAppointment: '2026-12-15T10:00:00', appointmentType: 'MEET_AND_GREET' }
    ]);

    expect(service.hasOverlap('2026-12-15T10:29:00', 'VET')).toBe(true);
    expect(service.hasOverlap('2026-12-15T10:30:00', 'VET')).toBe(false);
  });

  it('2b. allows each service to end exactly at closing time (17:00) but not after it', () => {
    expect(service.endsAfterClosing('2026-12-15T15:30:00', 'GROOMING')).toBe(false);
    expect(service.endsAfterClosing('2026-12-15T16:00:00', 'GROOMING')).toBe(true);
    expect(service.endsAfterClosing('2026-12-15T16:15:00', 'VET')).toBe(false);
    expect(service.endsAfterClosing('2026-12-15T16:16:00', 'VET')).toBe(true);
    expect(service.endsAfterClosing('2026-12-15T16:30:00', 'MEET_AND_GREET')).toBe(false);
    expect(service.endsAfterClosing('2026-12-15T16:45:00', 'MEET_AND_GREET')).toBe(true);
  });

  it('3. books a meet-and-greet for a selected animal', () => {
    let createdAppointmentId: number | undefined;
    service.bookMeetAndGreet(41, '2026-12-22T10:30:00').subscribe((appointment) => {
      createdAppointmentId = appointment.id;
    });

    const request = httpMock.expectOne(`${environment.apiUrl}/appointments/appointments`);
    expect(request.request.method).toBe('POST');
    expect(request.request.body).toEqual({
      animalId: 41,
      timeOfAppointment: '2026-12-22T10:30:00',
      appointmentType: 'MEET_AND_GREET'
    });
    request.flush({
      id: 8,
      animal: { id: 41, animalName: 'Poppy' },
      animalId: 41,
      timeOfAppointment: '2026-12-22T10:30:00',
      appointmentType: 'MEET_AND_GREET'
    });

    expect(createdAppointmentId).toBe(8);
  });

  it('4. applies optimistic move and rolls back when server returns 409 Conflict', () => {
    service.appointments.set([
      { id: 10, timeOfAppointment: '2026-12-15T09:00:00', appointmentType: 'VET' }
    ]);

    service.moveAppointmentOptimistic(10, '2026-12-15T11:00:00', true);
    expect(service.appointments()[0].timeOfAppointment).toBe('2026-12-15T11:00:00');

    const req = httpMock.expectOne(`${environment.apiUrl}/appointments/10`);
    req.flush({ message: 'Slot already taken' }, { status: 409, statusText: 'Conflict' });

    expect(service.appointments()[0].timeOfAppointment).toBe('2026-12-15T09:00:00');
    expect(service.bannerMessage()).toContain('409');
  });

  describe('rapid moves on the same appointment', () => {
    const NINE = '2026-12-15T09:00:00';
    const TEN = '2026-12-15T10:00:00';
    const ELEVEN = '2026-12-15T11:00:00';
    const TWELVE = '2026-12-15T12:00:00';
    const url = `${environment.apiUrl}/appointments/20`;
    const conflict = { status: 409, statusText: 'Conflict' };

    const currentSlot = () => service.appointments()[0].timeOfAppointment;
    const move = (slot: string) => service.moveAppointmentOptimistic(20, slot, true);

    // expectOne also proves that no second request is in flight at the same time
    const expectMoveTo = (slot: string) => {
      const request = httpMock.expectOne(url);
      expect(request.request.body.timeOfAppointment).toBe(slot);
      return {
        accept: () => request.flush({ id: 20, timeOfAppointment: slot, appointmentType: 'VET' }),
        reject: () => request.flush({ message: 'Conflict' }, conflict)
      };
    };

    beforeEach(() => {
      service.appointments.set([{ id: 20, timeOfAppointment: NINE, appointmentType: 'VET' }]);
    });

    it('5. keeps the latest slot when the first move fails and the second succeeds', () => {
      move(TEN);
      move(TWELVE);

      expectMoveTo(TEN).reject();
      expect(currentSlot()).toBe(TWELVE);

      expectMoveTo(TWELVE).accept();
      expect(currentSlot()).toBe(TWELVE);
      expect(service.bannerMessage()).toBe('Appointment rescheduled.');
    });

    it('6. rolls back to the original slot when both moves fail', () => {
      move(TEN);
      move(ELEVEN);

      expectMoveTo(TEN).reject();
      expectMoveTo(ELEVEN).reject();

      expect(currentSlot()).toBe(NINE);
      expect(service.bannerMessage()).toContain('409');
    });

    it('6b. rolls back to the first move when it succeeds and the second fails', () => {
      move(TEN);
      move(ELEVEN);

      expectMoveTo(TEN).accept();
      expect(currentSlot()).toBe(ELEVEN);

      expectMoveTo(ELEVEN).reject();
      expect(currentSlot()).toBe(TEN);
      expect(service.bannerMessage()).toContain('409');
    });

    it('6c. sends only the latest queued move and skips the ones in between', () => {
      move(TEN);
      move(ELEVEN);
      move(TWELVE);

      expectMoveTo(TEN).accept();
      expectMoveTo(TWELVE).accept();

      expect(currentSlot()).toBe(TWELVE);
    });

    it('6d. rolls a later move back to the last slot the server confirmed', () => {
      move(TEN);
      move(TWELVE);
      expectMoveTo(TEN).accept();
      expectMoveTo(TWELVE).accept();

      move(ELEVEN);
      expectMoveTo(ELEVEN).reject();

      expect(currentSlot()).toBe(TWELVE);
    });

    it('6e. sends nothing more when the queued move returns to the confirmed slot', () => {
      move(TEN);
      move(NINE);

      expectMoveTo(TEN).reject();

      httpMock.expectNone(url);
      expect(currentSlot()).toBe(NINE);
    });

    it('6f. drops the queued move when the appointment is cancelled', () => {
      move(TEN);
      move(ELEVEN);
      const firstMove = expectMoveTo(TEN);

      service.deleteAppointmentOptimistic(20, true);
      httpMock.expectOne({ method: 'DELETE', url }).flush(null);
      firstMove.accept();

      httpMock.expectNone(url);
      expect(service.appointments()).toEqual([]);
      expect(service.bannerMessage()).toBe('Appointment cancelled.');
    });
  });

  it('7. blocks unauthorized users from moving another user appointment', () => {
    service.appointments.set([
      { id: 50, timeOfAppointment: '2026-12-15T09:00:00', appointmentType: 'VET' }
    ]);

    service.moveAppointmentOptimistic(50, '2026-12-15T11:00:00', false);

    httpMock.expectNone(`${environment.apiUrl}/appointments/50`);
    expect(service.appointments()[0].timeOfAppointment).toBe('2026-12-15T09:00:00');
    expect(service.bannerMessage()).toContain('Access denied');
  });

  it('8. blocks booking a new appointment when it overlaps an existing slot', () => {
    service.appointments.set([
      { id: 60, timeOfAppointment: '2026-12-15T14:00:00', appointmentType: 'GROOMING' }
    ]);

    service.createAppointment('2026-12-15T15:00:00', 'VET', 2);

    httpMock.expectNone(`${environment.apiUrl}/appointments/appointments`);
    expect(service.bannerMessage()).toContain('overlaps');
  });

  it('9. restores a deleted appointment if DELETE fails on the server', () => {
    service.appointments.set([
      { id: 70, timeOfAppointment: '2026-12-15T12:00:00', appointmentType: 'VET' }
    ]);

    service.deleteAppointmentOptimistic(70, true);
    expect(service.appointments().length).toBe(0);

    const req = httpMock.expectOne(`${environment.apiUrl}/appointments/70`);
    req.flush({}, { status: 500, statusText: 'Server Error' });

    expect(service.appointments().length).toBe(1);
    expect(service.appointments()[0].id).toBe(70);
  });

  describe('failed cancellation', () => {
    const NINE = '2026-12-15T09:00:00';
    const TEN = '2026-12-15T10:00:00';
    const ELEVEN = '2026-12-15T11:00:00';
    const url = (id: number) => `${environment.apiUrl}/appointments/${id}`;
    const serverError = { status: 500, statusText: 'Server Error' };
    const slotOf = (id: number) =>
      service.appointments().find((a) => a.id === id)?.timeOfAppointment;

    beforeEach(() => {
      service.appointments.set([
        { id: 1, timeOfAppointment: NINE, appointmentType: 'VET' },
        { id: 2, timeOfAppointment: '2026-12-15T13:00:00', appointmentType: 'VET' }
      ]);
    });

    it('9b. keeps moves made to other appointments in the meantime', () => {
      service.deleteAppointmentOptimistic(1, true);
      service.moveAppointmentOptimistic(2, '2026-12-15T15:00:00', true);
      httpMock
        .expectOne(url(2))
        .flush({ id: 2, timeOfAppointment: '2026-12-15T15:00:00', appointmentType: 'VET' });
      httpMock.expectOne(url(1)).flush({}, serverError);

      expect(slotOf(1)).toBe(NINE);
      expect(slotOf(2)).toBe('2026-12-15T15:00:00');
    });

    it('9c. restores the slot the server confirmed when a move finished during the cancellation', () => {
      service.moveAppointmentOptimistic(1, TEN, true);
      const firstMove = httpMock.expectOne(url(1));
      service.moveAppointmentOptimistic(1, ELEVEN, true);
      service.deleteAppointmentOptimistic(1, true);
      const cancellation = httpMock.expectOne({ method: 'DELETE', url: url(1) });

      firstMove.flush({ id: 1, timeOfAppointment: TEN, appointmentType: 'VET' });
      cancellation.flush({}, serverError);

      expect(slotOf(1)).toBe(TEN);
    });

    it('9d. does not duplicate the appointment if the list was reloaded in the meantime', () => {
      service.deleteAppointmentOptimistic(1, true);
      service.loadAppointments(false);
      httpMock
        .expectOne(`${environment.apiUrl}/appointments/my`)
        .flush([{ id: 1, timeOfAppointment: NINE, appointmentType: 'VET' }]);
      httpMock.expectOne(url(1)).flush({}, serverError);

      expect(service.appointments().map((a) => a.id)).toEqual([1]);
    });
  });
});