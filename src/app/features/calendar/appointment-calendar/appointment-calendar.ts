import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/authService';
import {
  AppointmentType,
  CalendarAppointment,
  CalendarStateService
} from '../../../core/services/calendarStateService';

@Component({
  selector: 'app-appointment-calendar',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './appointment-calendar.html',
  styleUrl: './appointment-calendar.scss'
})
export class AppointmentCalendarComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly calendar = inject(CalendarStateService);

  readonly viewMode = signal<'week' | 'day'>('week');
  readonly anchorDate = signal<string>('2026-12-15'); // Matches seed data date
  readonly draggedAppt = signal<CalendarAppointment | null>(null);
  readonly hoverSlotIso = signal<string | null>(null);

  // Quick booking form state
  newDate = '2026-12-15';
  newHour = 11;
  newType: AppointmentType = 'VET';

  readonly hours = Array.from({ length: 8 }, (_, index) => index + 9);

  readonly visibleDays = computed<string[]>(() => {
    const base = new Date(this.anchorDate() + 'T00:00:00');
    if (this.viewMode() === 'day') {
      return [this.formatDate(base)];
    }
    // 5-day workweek starting at anchorDate
    return Array.from({ length: 5 }, (_, idx) => {
      const d = new Date(base);
      d.setDate(base.getDate() + idx);
      return this.formatDate(d);
    });
  });

  ngOnInit(): void {
    this.calendar.loadAppointments(this.auth.isStaff());
  }

  canEditAppointment(appt: CalendarAppointment): boolean {
    if (this.auth.isStaff()) return true;
    return this.calendar.getOwnerId(appt) === this.auth.customerId();
  }

  buildSlotIso(day: string, hour: number): string {
    const padded = hour.toString().padStart(2, '0');
    return `${day}T${padded}:00:00`;
  }

  appointmentsInSlot(day: string, hour: number): CalendarAppointment[] {
    const prefix = `${day}T${hour.toString().padStart(2, '0')}`;
    return this.calendar
      .appointments()
      .filter((a) => typeof a.timeOfAppointment === 'string' && a.timeOfAppointment.startsWith(prefix));
  }

  // --- HTML5 Drag-and-Drop Handlers ---
  onDragStart(event: DragEvent, appt: CalendarAppointment): void {
    if (!this.canEditAppointment(appt)) {
      event.preventDefault();
      return;
    }
    this.draggedAppt.set(appt);
    event.dataTransfer?.setData('text/plain', String(appt.id));
  }

  onDragOver(event: DragEvent, slotIso: string): void {
    event.preventDefault();
    this.hoverSlotIso.set(slotIso);
  }

  onDragLeave(): void {
    this.hoverSlotIso.set(null);
  }

  onDrop(event: DragEvent, targetSlotIso: string): void {
    event.preventDefault();
    this.hoverSlotIso.set(null);
    const appt = this.draggedAppt();
    this.draggedAppt.set(null);
    if (!appt) return;

    this.calendar.moveAppointmentOptimistic(appt.id, targetSlotIso, this.canEditAppointment(appt));
  }

  isHoveredConflict(slotIso: string): boolean {
    const dragging = this.draggedAppt();
    if (!dragging || this.hoverSlotIso() !== slotIso) return false;
    return this.calendar.hasOverlap(slotIso, dragging.appointmentType, dragging.id);
  }

  // --- Keyboard Alternative (Arrow Keys + Accessible Shift Buttons) ---
  onCardKeydown(event: KeyboardEvent, appt: CalendarAppointment): void {
    if (!this.canEditAppointment(appt)) return;

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      this.shiftAppointment(appt, 0, 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      this.shiftAppointment(appt, 0, -1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      this.shiftAppointment(appt, 1, 0);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      this.shiftAppointment(appt, -1, 0);
    }
  }

  shiftAppointment(appt: CalendarAppointment, dayDelta: number, hourDelta: number): void {
    const current = new Date(appt.timeOfAppointment);
    current.setDate(current.getDate() + dayDelta);
    current.setHours(current.getHours() + hourDelta);

    const nextHour = current.getHours();
    if (nextHour < 9 || nextHour > 16) return;

    const newIso = `${this.formatDate(current)}T${nextHour.toString().padStart(2, '0')}:00:00`;
    this.calendar.moveAppointmentOptimistic(appt.id, newIso, this.canEditAppointment(appt));
  }

  onCancelAppointment(appt: CalendarAppointment): void {
    if (confirm(`Cancel this ${appt.appointmentType} appointment?`)) {
      this.calendar.deleteAppointmentOptimistic(appt.id, this.canEditAppointment(appt));
    }
  }

  onBookAppointment(): void {
    const customerId = this.auth.customerId();
    if (!customerId) return;
    const slotIso = this.buildSlotIso(this.newDate, Number(this.newHour));
    this.calendar.createAppointment(slotIso, this.newType, customerId);
  }

  private formatDate(d: Date): string {
    const y = d.getFullYear();
    const m = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
}