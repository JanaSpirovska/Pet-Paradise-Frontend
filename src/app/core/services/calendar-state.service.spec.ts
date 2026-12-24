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

  it('5. keeps the latest slot when two rapid consecutive moves occur and the second succeeds', () => {
    service.appointments.set([
      { id: 20, timeOfAppointment: '2026-12-15T09:00:00', appointmentType: 'VET' }
    ]);

    service.moveAppointmentOptimistic(20, '2026-12-15T10:00:00', true);
    service.moveAppointmentOptimistic(20, '2026-12-15T12:00:00', true);

    const reqs = httpMock.match(`${environment.apiUrl}/appointments/20`);
    expect(reqs.length).toBe(2);

    reqs[0].flush({}, { status: 500, statusText: 'Server Error' });
    expect(service.appointments()[0].timeOfAppointment).toBe('2026-12-15T12:00:00');

    reqs[1].flush({ id: 20, timeOfAppointment: '2026-12-15T12:00:00', appointmentType: 'VET' });
    expect(service.appointments()[0].timeOfAppointment).toBe('2026-12-15T12:00:00');
  });

  it('6. rolls back to the original slot when two rapid moves both fail', () => {
    service.appointments.set([
      { id: 30, timeOfAppointment: '2026-12-15T09:00:00', appointmentType: 'VET' }
    ]);

    service.moveAppointmentOptimistic(30, '2026-12-15T10:00:00', true);
    service.moveAppointmentOptimistic(30, '2026-12-15T11:00:00', true);

    const reqs = httpMock.match(`${environment.apiUrl}/appointments/30`);
    expect(reqs.length).toBe(2);

    reqs[0].flush({ message: 'Conflict' }, { status: 409, statusText: 'Conflict' });
    reqs[1].flush({ message: 'Conflict' }, { status: 409, statusText: 'Conflict' });

    expect(service.appointments()[0].timeOfAppointment).toBe('2026-12-15T09:00:00');
    expect(service.bannerMessage()).toContain('409');
  });
  
    it('6b. rolls back to the first move slot when the first move succeeds and the second fails', () => {
    service.appointments.set([
      { id: 35, timeOfAppointment: '2026-12-15T09:00:00', appointmentType: 'VET' }
    ]);

    // Move 1: 09:00 -> 10:00, then Move 2: 10:00 -> 11:00
    service.moveAppointmentOptimistic(35, '2026-12-15T10:00:00', true);
    service.moveAppointmentOptimistic(35, '2026-12-15T11:00:00', true);

    const reqs = httpMock.match(`${environment.apiUrl}/appointments/35`);
    expect(reqs.length).toBe(2);

    // First move succeeds on server (server now has 10:00)
    reqs[0].flush({ id: 35, timeOfAppointment: '2026-12-15T10:00:00', appointmentType: 'VET' });
    // UI stays on optimistic 11:00 while second move is in flight
    expect(service.appointments()[0].timeOfAppointment).toBe('2026-12-15T11:00:00');

    // Second move fails -> must roll back to 10:00 (what the server saved), NOT 09:00
    reqs[1].flush({ message: 'Conflict' }, { status: 409, statusText: 'Conflict' });
    expect(service.appointments()[0].timeOfAppointment).toBe('2026-12-15T10:00:00');
    expect(service.bannerMessage()).toContain('409');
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
});