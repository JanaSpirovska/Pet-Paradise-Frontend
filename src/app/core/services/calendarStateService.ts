import { Injectable, inject, signal } from '@angular/core';
import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { environment } from '../../../environments/environment';

export type AppointmentType = 'VET' | 'GROOMING';

export interface CalendarAppointment {
  id: number;
  timeOfAppointment: string; // ISO string e.g. '2026-12-15T10:00:00'
  appointmentType: AppointmentType;
  customerId: number;
  deletedAt?: string | null;
}

@Injectable({
  providedIn: 'root'
})
export class CalendarStateService {
  private http = inject(HttpClient);

  readonly appointments = signal<CalendarAppointment[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly bannerMessage = signal<string | null>(null);

  // Tracks latest move version per appointment ID to safely handle two quick moves in a row
  private moveVersion = new Map<number, number>();

  getDurationMinutes(type: AppointmentType): number {
    return type === 'GROOMING' ? 90 : 45;
  }

  hasOverlap(
    proposedStartIso: string,
    type: AppointmentType,
    excludeId?: number
  ): boolean {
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

  moveAppointmentOptimistic(
    appointmentId: number,
    newStartIso: string,
    canEdit: boolean
  ): void {
    this.bannerMessage.set(null);

    if (!canEdit) {
      this.bannerMessage.set('You can only reschedule your own appointments.');
      return;
    }

    const currentList = this.appointments();
    const target = currentList.find((a) => a.id === appointmentId);
    if (!target || target.timeOfAppointment === newStartIso) return;

    // Client-side overlap check for immediate feedback
    if (this.hasOverlap(newStartIso, target.appointmentType, appointmentId)) {
      this.bannerMessage.set('Cannot move here: time slot overlaps with another appointment.');
      return;
    }

    // Increment per-appointment move version to handle rapid consecutive drags
    const nextVersion = (this.moveVersion.get(appointmentId) ?? 0) + 1;
    this.moveVersion.set(appointmentId, nextVersion);

    const previousTime = target.timeOfAppointment;

    // 1. Optimistic UI update: reflect new slot immediately
    this.appointments.update((list) =>
      list.map((a) =>
        a.id === appointmentId ? { ...a, timeOfAppointment: newStartIso } : a
      )
    );

    // 2. Persist to Spring Boot backend
    this.http
      .put<CalendarAppointment>(`${environment.apiUrl}/appointments/${appointmentId}`, {
        timeOfAppointment: newStartIso,
        appointmentType: target.appointmentType,
        customerId: target.customerId
      })
      .subscribe({
        next: (saved) => {
          // Only apply server response if no newer move has been triggered since
          if (this.moveVersion.get(appointmentId) === nextVersion) {
            this.appointments.update((list) =>
              list.map((a) => (a.id === appointmentId ? saved : a))
            );
          }
        },
        error: (err: HttpErrorResponse) => {
          // Roll back only if this is still the latest move attempt for this appointment
          if (this.moveVersion.get(appointmentId) === nextVersion) {
            this.appointments.update((list) =>
              list.map((a) =>
                a.id === appointmentId ? { ...a, timeOfAppointment: previousTime } : a
              )
            );
            const reason =
              err.status === 409
                ? 'Slot conflict (409): someone else booked this time. Move rolled back.'
                : 'Could not save appointment move. Reverted to previous time.';
            this.bannerMessage.set(reason);
          }
        }
      });
  }
}
