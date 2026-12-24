import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';

export type AppointmentType = 'VET' | 'GROOMING' | 'MEET_AND_GREET';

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

@Injectable({
  providedIn: 'root'
})
export class CalendarStateService {
  private http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  readonly appointments = signal<CalendarAppointment[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly bannerMessage = signal<string | null>(null);

  // Per-appointment move counter + last server-confirmed slot for safe rollback across rapid moves
  private moveVersion = new Map<number, number>();
  private confirmedSlot = new Map<number, string>();

  getOwnerId(appt: CalendarAppointment): number | undefined {
    return appt.customer?.id ?? appt.customerId;
  }

  getDurationMinutes(type: AppointmentType): number {
    if (type === 'GROOMING') return 90;
    if (type === 'MEET_AND_GREET') return 30;
    return 45;
  }

  loadAppointments(isStaff: boolean): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    if (isStaff) {
      this.http
        .get<{ content: CalendarAppointment[] }>(`${this.baseUrl}/appointments/appointments?size=100`)
        .subscribe({
          next: (page) => {
            this.confirmedSlot.clear();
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
            this.confirmedSlot.clear();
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

    // Preserve the true server-confirmed slot if no prior move is currently in flight
    if (!this.confirmedSlot.has(appointmentId)) {
      this.confirmedSlot.set(appointmentId, target.timeOfAppointment);
    }

    const nextVersion = (this.moveVersion.get(appointmentId) ?? 0) + 1;
    this.moveVersion.set(appointmentId, nextVersion);

    // 1. Optimistic update: move immediately in Signals
    this.appointments.update((list) =>
      list.map((a) => (a.id === appointmentId ? { ...a, timeOfAppointment: newStartIso } : a))
    );

    // 2. Persist to backend and roll back to the latest server-confirmed slot if rejected
    this.http
      .put<CalendarAppointment>(`${this.baseUrl}/appointments/${appointmentId}`, {
        timeOfAppointment: newStartIso,
        appointmentType: target.appointmentType
      })
      .subscribe({
        next: (saved) => {
          const confirmedTime =
            typeof saved?.timeOfAppointment === 'string'
              ? saved.timeOfAppointment
              : newStartIso;

          // Always record the latest slot confirmed by the server
          this.confirmedSlot.set(appointmentId, confirmedTime);

          if (this.moveVersion.get(appointmentId) === nextVersion) {
            this.confirmedSlot.delete(appointmentId);
            this.appointments.update((list) =>
              list.map((a) =>
                a.id === appointmentId
                  ? {
                      ...a,
                      ...saved,
                      timeOfAppointment: confirmedTime
                    }
                  : a
              )
            );
            this.bannerMessage.set('Appointment rescheduled.');
          }
        },
        error: (err: HttpErrorResponse) => {
          if (this.moveVersion.get(appointmentId) === nextVersion) {
            const latestConfirmedSlot =
              this.confirmedSlot.get(appointmentId) ?? target.timeOfAppointment;
            this.confirmedSlot.delete(appointmentId);
            this.appointments.update((list) =>
              list.map((a) =>
                a.id === appointmentId
                  ? { ...a, timeOfAppointment: latestConfirmedSlot }
                  : a
              )
            );
            this.bannerMessage.set(
              err.status === 409
                ? 'Conflict (409): another user took this slot. Appointment rolled back.'
                : 'Server error while saving move. Reverted to previous slot.'
            );
          }
        }
      });
  }

  deleteAppointmentOptimistic(appointmentId: number, canEdit: boolean): void {
    this.bannerMessage.set(null);

    if (!canEdit) {
      this.bannerMessage.set('Access denied: you can only cancel your own appointments.');
      return;
    }

    const previousList = this.appointments();
    const target = previousList.find((a) => a.id === appointmentId);
    if (!target) return;

    // 1. Optimistic removal from calendar grid
    this.appointments.update((list) => list.filter((a) => a.id !== appointmentId));

    // 2. Call DELETE /appointments/{id} and roll back if it fails
    this.http.delete(`${this.baseUrl}/appointments/${appointmentId}`).subscribe({
      next: () => {
        this.bannerMessage.set('Appointment cancelled.');
      },
      error: () => {
        this.appointments.set(previousList);
        this.bannerMessage.set('Could not cancel appointment. Restored to schedule.');
      }
    });
  }
}
