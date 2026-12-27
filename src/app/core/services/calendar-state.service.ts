import { Injectable, inject, linkedSignal, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuthService, AuthSession } from './authService';

export const CLOSING_HOUR = 17;

export type AppointmentType = 'VET' | 'GROOMING' | 'MEET_AND_GREET';

export const APPOINTMENT_LABELS: Record<AppointmentType, string> = {
  VET: 'Vet Checkup',
  GROOMING: 'Grooming',
  MEET_AND_GREET: 'Meet & Greet'
};

export interface CalendarAppointment {
  id: number;
  timeOfAppointment: string; // e.g. '2026-12-15T10:00:00'
  appointmentType: AppointmentType;
  customer?: { id: number; name?: string };
  customerId?: number;
  animal?: { id: number; animalName: string };
  animalId?: number;
  deletedAt?: string | null;
}

interface PendingMove {
  appointmentType: AppointmentType;
  confirmedSlot: string; // last slot the server accepted, used for rollback
  queuedSlot: string | null; // latest move made while a request is in flight
}

@Injectable({
  providedIn: 'root'
})
export class CalendarStateService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private readonly baseUrl = environment.apiUrl;

  // Both reset whenever the session changes, so nothing carries over to another user
  readonly appointments = linkedSignal<AuthSession | null, CalendarAppointment[]>({
    source: this.auth.session,
    computation: () => []
  });
  readonly bannerMessage = linkedSignal<AuthSession | null, string | null>({
    source: this.auth.session,
    computation: () => null
  });
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  // One entry per appointment with a PUT in flight, so its moves reach the server one at a time
  private readonly pendingMoves = new Map<number, PendingMove>();
  // Appointments hidden while their DELETE is in flight, kept so a failed one can be restored
  private readonly cancelling = new Map<number, CalendarAppointment>();

  getOwnerId(appt: CalendarAppointment): number | undefined {
    return appt.customer?.id ?? appt.customerId;
  }

  getDurationMinutes(type: AppointmentType): number {
    if (type === 'GROOMING') return 90;
    if (type === 'MEET_AND_GREET') return 30;
    return 45;
  }

  // True when an appointment starting then would still be running at closing time
  endsAfterClosing(startIso: string, type: AppointmentType): boolean {
    const start = new Date(startIso);
    const closing = new Date(start);
    closing.setHours(CLOSING_HOUR, 0, 0, 0);
    return start.getTime() + this.getDurationMinutes(type) * 60_000 > closing.getTime();
  }

  // Why this service can never use a slot, whatever else is booked; null when it is open
  closedSlotReason(slotIso: string, type: AppointmentType): string | null {
    const start = new Date(slotIso);
    if (start.getDay() === 0 || start.getDay() === 6) {
      return 'Shelter is closed on weekends. Please choose Monday–Friday.';
    }
    if (start.getTime() <= Date.now()) {
      return 'That time has already passed. Please choose a future slot.';
    }
    if (this.endsAfterClosing(slotIso, type)) {
      const minutes = this.getDurationMinutes(type);
      return `${APPOINTMENT_LABELS[type]} takes ${minutes} minutes and would run past closing time (${CLOSING_HOUR}:00). Please choose an earlier slot.`;
    }
    return null;
  }

  loadAppointments(isStaff: boolean): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    if (isStaff) {
      this.http
        .get<{ content: CalendarAppointment[] }>(`${this.baseUrl}/appointments/appointments?size=100`)
        .subscribe({
          next: (page) => {
            this.appointments.set(page.content);
            this.isLoading.set(false);
          },
          error: () => {
            this.errorMessage.set('Could not load shelter appointments. Please retry.');
            this.isLoading.set(false);
          }
        });
    } else {
      this.http
        .get<CalendarAppointment[]>(`${this.baseUrl}/appointments/my`)
        .subscribe({
          next: (list) => {
            this.appointments.set(list);
            this.isLoading.set(false);
          },
          error: () => {
            this.errorMessage.set('Could not load your appointments. Please retry.');
            this.isLoading.set(false);
          }
        });
    }
  }

  hasOverlap(proposedStartIso: string, type: AppointmentType, excludeId?: number): boolean {
    const startA = new Date(proposedStartIso).getTime();
    const endA = startA + this.getDurationMinutes(type) * 60_000;

    return this.appointments().some((appt) => {
      if (appt.deletedAt || (excludeId !== undefined && appt.id === excludeId)) {
        return false;
      }
      const startB = new Date(appt.timeOfAppointment).getTime();
      const endB = startB + this.getDurationMinutes(appt.appointmentType) * 60_000;
      return startA < endB && endA > startB;
    });
  }

  createAppointment(timeOfAppointment: string, appointmentType: AppointmentType, customerId: number): void {
    this.bannerMessage.set(null);

    if (this.hasOverlap(timeOfAppointment, appointmentType)) {
      this.bannerMessage.set('Cannot book: that time slot overlaps with an existing appointment.');
      return;
    }

    this.http
      .post<CalendarAppointment>(`${this.baseUrl}/appointments/appointments`, {
        timeOfAppointment,
        appointmentType,
        customer: { id: customerId }
      })
      .subscribe({
        next: (created) => {
          this.appointments.update((list) => [...list, created]);
          this.bannerMessage.set('Appointment booked successfully.');
        },
        error: (err: HttpErrorResponse) => {
          this.bannerMessage.set(
            err.status === 409
              ? 'Slot conflict (409): someone else just booked this time.'
              : 'Failed to create appointment.'
          );
        }
      });
  }

  bookMeetAndGreet(animalId: number, timeOfAppointment: string): Observable<CalendarAppointment> {
    return this.http.post<CalendarAppointment>(`${this.baseUrl}/appointments/appointments`, {
      animalId,
      timeOfAppointment,
      appointmentType: 'MEET_AND_GREET'
    });
  }

  moveAppointmentOptimistic(appointmentId: number, newStartIso: string, canEdit: boolean): void {
    this.bannerMessage.set(null);

    if (!canEdit) {
      this.bannerMessage.set('Access denied: you can only reschedule your own appointments.');
      return;
    }

    const target = this.appointments().find((a) => a.id === appointmentId);
    if (!target || target.timeOfAppointment === newStartIso) return;

    if (this.hasOverlap(newStartIso, target.appointmentType, appointmentId)) {
      this.bannerMessage.set('Cannot move here: time slot overlaps with another appointment.');
      return;
    }

    // Optimistic update: show the new slot before the server answers
    this.setSlot(appointmentId, newStartIso);

    const pending = this.pendingMoves.get(appointmentId);
    if (pending) {
      pending.queuedSlot = newStartIso;
      return;
    }

    this.pendingMoves.set(appointmentId, {
      appointmentType: target.appointmentType,
      confirmedSlot: target.timeOfAppointment,
      queuedSlot: null
    });
    this.sendMove(appointmentId, newStartIso);
  }

  private sendMove(appointmentId: number, slot: string): void {
    const pending = this.pendingMoves.get(appointmentId);
    if (!pending) return;

    this.http
      .put<CalendarAppointment | null>(`${this.baseUrl}/appointments/${appointmentId}`, {
        timeOfAppointment: slot,
        appointmentType: pending.appointmentType
      })
      .subscribe({
        next: (saved) => {
          pending.confirmedSlot = saved?.timeOfAppointment ?? slot;
          this.settleMove(appointmentId, pending, 'Appointment rescheduled.');
        },
        error: (err: HttpErrorResponse) => {
          this.settleMove(
            appointmentId,
            pending,
            err.status === 409
              ? 'Conflict (409): another user took this slot. Appointment rolled back.'
              : 'Server error while saving move. Reverted to previous slot.'
          );
        }
      });
  }

  // Sends the queued move if there is one; otherwise shows the slot the server last confirmed
  private settleMove(appointmentId: number, pending: PendingMove, message: string): void {
    const isCancelled = !this.appointments().some((a) => a.id === appointmentId);
    const nextSlot = pending.queuedSlot;
    pending.queuedSlot = null;

    if (!isCancelled && nextSlot !== null && nextSlot !== pending.confirmedSlot) {
      this.sendMove(appointmentId, nextSlot);
      return;
    }

    this.pendingMoves.delete(appointmentId);
    if (isCancelled) {
      const hidden = this.cancelling.get(appointmentId);
      if (hidden) {
        this.cancelling.set(appointmentId, { ...hidden, timeOfAppointment: pending.confirmedSlot });
      }
      return;
    }

    this.setSlot(appointmentId, pending.confirmedSlot);
    // A queued move back to the confirmed slot already has the result the user asked for
    this.bannerMessage.set(nextSlot === null ? message : 'Appointment rescheduled.');
  }

  private setSlot(appointmentId: number, slot: string): void {
    this.appointments.update((list) =>
      list.map((a) => (a.id === appointmentId ? { ...a, timeOfAppointment: slot } : a))
    );
  }

  deleteAppointmentOptimistic(appointmentId: number, canEdit: boolean): void {
    this.bannerMessage.set(null);

    if (!canEdit) {
      this.bannerMessage.set('Access denied: you can only cancel your own appointments.');
      return;
    }

    const target = this.appointments().find((a) => a.id === appointmentId);
    if (!target) return;
    this.cancelling.set(appointmentId, target);

    // 1. Optimistic removal from calendar grid
    this.appointments.update((list) => list.filter((a) => a.id !== appointmentId));

    // 2. Call DELETE /appointments/{id} and roll back if it fails
    this.http.delete(`${this.baseUrl}/appointments/${appointmentId}`).subscribe({
      next: () => {
        this.cancelling.delete(appointmentId);
        this.appointments.update((list) => list.filter((a) => a.id !== appointmentId));
        this.bannerMessage.set('Appointment cancelled.');
      },
      error: () => {
        const restored = this.cancelling.get(appointmentId) ?? target;
        this.cancelling.delete(appointmentId);
        // Restore only this appointment, unless a reload already brought it back
        this.appointments.update((list) =>
          list.some((a) => a.id === appointmentId) ? list : [...list, restored]
        );
        this.bannerMessage.set('Could not cancel appointment. Restored to schedule.');
      }
    });
  }
}
