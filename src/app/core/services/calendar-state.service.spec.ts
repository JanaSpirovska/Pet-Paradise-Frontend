import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { CalendarStateService } from './calendarStateService';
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

    // 10:00 + 90m ends at 11:30 -> 11:00 overlaps, 11:30 is free
    expect(service.hasOverlap('2026-12-15T11:00:00', 'VET')).toBe(true);
    expect(service.hasOverlap('2026-12-15T11:30:00', 'VET')).toBe(false);
  });

  it('uses a 30-minute duration for meet-and-greet appointments', () => {
    service.appointments.set([
      { id: 2, timeOfAppointment: '2026-12-15T10:00:00', appointmentType: 'MEET_AND_GREET' }
    ]);

    expect(service.hasOverlap('2026-12-15T10:29:00', 'VET')).toBe(true);
    expect(service.hasOverlap('2026-12-15T10:30:00', 'VET')).toBe(false);
  });

  it('books a meet-and-greet for a selected animal', () => {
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

  it('2. applies optimistic move and rolls back when server returns 409 Conflict', () => {
    service.appointments.set([
      { id: 10, timeOfAppointment: '2026-12-15T09:00:00', appointmentType: 'VET' }
    ]);

    service.moveAppointmentOptimistic(10, '2026-12-15T11:00:00', true);

    // Immediately moved in UI before HTTP responds
    expect(service.appointments()[0].timeOfAppointment).toBe('2026-12-15T11:00:00');

    // Simulate backend 409 Conflict
    const req = httpMock.expectOne(`${environment.apiUrl}/appointments/10`);
    req.flush({ message: 'Slot already taken' }, { status: 409, statusText: 'Conflict' });

    // Rolled back to original 09:00 slot
    expect(service.appointments()[0].timeOfAppointment).toBe('2026-12-15T09:00:00');
    expect(service.bannerMessage()).toContain('409');
  });

  it('3. keeps the latest slot when two rapid consecutive moves occur on the same appointment', () => {
    service.appointments.set([
      { id: 20, timeOfAppointment: '2026-12-15T09:00:00', appointmentType: 'VET' }
    ]);

    // User quickly moves 09:00 -> 10:00, then immediately 10:00 -> 12:00
    service.moveAppointmentOptimistic(20, '2026-12-15T10:00:00', true);
    service.moveAppointmentOptimistic(20, '2026-12-15T12:00:00', true);

    const reqs = httpMock.match(`${environment.apiUrl}/appointments/20`);
    expect(reqs.length).toBe(2);

    // First (stale) request fails -> must NOT overwrite the second move
    reqs[0].flush({}, { status: 500, statusText: 'Server Error' });
    expect(service.appointments()[0].timeOfAppointment).toBe('2026-12-15T12:00:00');

    // Second (latest) request succeeds
    reqs[1].flush({ id: 20, timeOfAppointment: '2026-12-15T12:00:00', appointmentType: 'VET' });
    expect(service.appointments()[0].timeOfAppointment).toBe('2026-12-15T12:00:00');
  });
});
