import {
  Component,
  ElementRef,
  Injector,
  afterNextRender,
  inject,
  input,
  model,
  output,
  signal
} from '@angular/core';
import { AuthService } from '../../../core/services/authService';
import {
  APPOINTMENT_LABELS,
  CalendarAppointment,
  CalendarStateService
} from '../../../core/services/calendar-state.service';
import { SLOT_HOURS, buildSlotIso, formatDate, skipWeekend } from '../calendar-dates';

@Component({
  selector: 'app-calendar-grid',
  standalone: true,
  templateUrl: './calendar-grid.html',
  styleUrl: './calendar-grid.scss'
})
export class CalendarGridComponent {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly injector = inject(Injector);
  private readonly auth = inject(AuthService);
  readonly calendar = inject(CalendarStateService);

  readonly days = input.required<string[]>();
  // Asks the page to bring a day into view when a move leaves the visible range
  readonly showDay = output<string>();

  readonly typeLabels = APPOINTMENT_LABELS;
  readonly hours = SLOT_HOURS;
  readonly buildSlotIso = buildSlotIso;

  readonly draggedAppt = signal<CalendarAppointment | null>(null);
  readonly hoverSlotIso = signal<string | null>(null);

  // Keyboard move: Enter/Space starts it, Arrow keys preview, Enter confirms, Escape cancels.
  // The page reads these two to hide its empty message and to announce the status.
  readonly movingAppt = model<CalendarAppointment | null>(null);
  readonly statusMessage = model<string | null>(null);
  readonly targetSlotIso = signal<string | null>(null);

  canEditAppointment(appt: CalendarAppointment): boolean {
    if (this.auth.isStaff()) return true;
    return this.calendar.getOwnerId(appt) === this.auth.customerId();
  }

  clientName(appt: CalendarAppointment): string {
    if (appt.customer?.name) return appt.customer.name;
    const ownerId = this.calendar.getOwnerId(appt);
    // A newly booked appointment comes back without the customer's name
    if (ownerId !== undefined && ownerId === this.auth.customerId()) return this.auth.userName() ?? 'You';
    return `Client #${ownerId ?? 'N/A'}`;
  }

  appointmentsInSlot(day: string, hour: number): CalendarAppointment[] {
    const prefix = `${day}T${hour.toString().padStart(2, '0')}`;
    return this.calendar
      .appointments()
      .filter((a) => typeof a.timeOfAppointment === 'string' && a.timeOfAppointment.startsWith(prefix));
  }

  // End time (HH:mm) of an appointment that started in an earlier slot and still runs into this one
  busyUntil(slotIso: string): string | null {
    const slotStart = new Date(slotIso).getTime();
    const endTimes = this.calendar
      .appointments()
      .filter((appt) => !appt.deletedAt)
      .map((appt) => {
        const start = new Date(appt.timeOfAppointment).getTime();
        const end = start + this.calendar.getDurationMinutes(appt.appointmentType) * 60_000;
        return { start, end };
      })
      .filter(({ start, end }) => start < slotStart && end > slotStart)
      .map(({ end }) => end);
    if (endTimes.length === 0) return null;

    const end = new Date(Math.max(...endTimes));
    return `${end.getHours()}:${end.getMinutes().toString().padStart(2, '0')}`;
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
    const closedReason = this.calendar.closedSlotReason(targetSlotIso, appt.appointmentType);
    if (closedReason) {
      this.calendar.bannerMessage.set(closedReason);
      return;
    }

    this.calendar.moveAppointmentOptimistic(appt.id, targetSlotIso, this.canEditAppointment(appt));
  }

  isMovingWithKeyboard(appt: CalendarAppointment): boolean {
    return this.movingAppt()?.id === appt.id;
  }

  isSlotPreview(slotIso: string): boolean {
    if (this.movingAppt() && this.targetSlotIso() === slotIso) {
      return !this.isSlotConflict(slotIso);
    }
    return this.hoverSlotIso() === slotIso && !this.isSlotConflict(slotIso);
  }

  isSlotConflict(slotIso: string): boolean {
    const kbdAppt = this.movingAppt();
    if (kbdAppt && this.targetSlotIso() === slotIso) {
      return this.isSlotBlocked(slotIso, kbdAppt);
    }
    const dragging = this.draggedAppt();
    if (!dragging || this.hoverSlotIso() !== slotIso) return false;
    return this.isSlotBlocked(slotIso, dragging);
  }

  private isSlotBlocked(slotIso: string, appt: CalendarAppointment): boolean {
    return (
      this.calendar.closedSlotReason(slotIso, appt.appointmentType) !== null ||
      this.calendar.hasOverlap(slotIso, appt.appointmentType, appt.id)
    );
  }

  isKeyboardTarget(slotIso: string): boolean {
    return this.movingAppt() !== null && this.targetSlotIso() === slotIso;
  }

  getCardAriaLabel(appt: CalendarAppointment): string {
    const base = `${this.typeLabels[appt.appointmentType]} appointment at ${appt.timeOfAppointment}`;
    if (!this.canEditAppointment(appt)) {
      return `${base}. Read-only.`;
    }
    if (this.isMovingWithKeyboard(appt)) {
      return `${base}. Moving mode active. Target ${this.targetSlotIso() ?? appt.timeOfAppointment}. Use Arrow keys to choose a slot, Enter to confirm, Escape to cancel.`;
    }
    return `${base}. Press Enter or Arrow keys to reschedule.`;
  }

  // --- Keyboard Alternative (Arrow Keys + Enter to Confirm / Escape to Cancel + Shift Buttons) ---
  onCardKeydown(event: KeyboardEvent, appt: CalendarAppointment): void {
    // Do not intercept keys pressed on child action buttons
    if (event.target !== event.currentTarget) return;
    if (!this.canEditAppointment(appt)) return;

    const isActive = this.isMovingWithKeyboard(appt);

    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault();
      if (isActive) {
        this.confirmKeyboardMove();
      } else {
        this.startKeyboardMove(appt);
      }
      return;
    }

    if (event.key === 'Escape' && isActive) {
      event.preventDefault();
      this.cancelKeyboardMove();
      return;
    }

    if (event.key === 'ArrowDown') {
      event.preventDefault();
      if (!isActive) this.startKeyboardMove(appt);
      this.stepKeyboardTarget(0, 1);
    } else if (event.key === 'ArrowUp') {
      event.preventDefault();
      if (!isActive) this.startKeyboardMove(appt);
      this.stepKeyboardTarget(0, -1);
    } else if (event.key === 'ArrowRight') {
      event.preventDefault();
      if (!isActive) this.startKeyboardMove(appt);
      this.stepKeyboardTarget(1, 0);
    } else if (event.key === 'ArrowLeft') {
      event.preventDefault();
      if (!isActive) this.startKeyboardMove(appt);
      this.stepKeyboardTarget(-1, 0);
    }
  }

  startKeyboardMove(appt: CalendarAppointment): void {
    if (!this.canEditAppointment(appt)) return;
    const normalizedIso = this.normalizeSlotIso(appt.timeOfAppointment);
    this.movingAppt.set(appt);
    this.targetSlotIso.set(normalizedIso);
    this.statusMessage.set(
      `Moving ${this.typeLabels[appt.appointmentType]} appointment from ${this.formatSlotLabel(normalizedIso)}. Use Arrow keys to select a slot, Enter to confirm, or Escape to cancel.`
    );
  }

  cancelKeyboardMove(): void {
    const appt = this.movingAppt();
    if (!appt) return;
    this.movingAppt.set(null);
    this.targetSlotIso.set(null);
    this.statusMessage.set(`Cancelled moving ${this.typeLabels[appt.appointmentType]} appointment.`);
    this.focusAppointmentCard(appt.id);
  }

  confirmKeyboardMove(): void {
    const appt = this.movingAppt();
    const targetIso = this.targetSlotIso();
    if (!appt || !targetIso) return;

    const currentIso = this.normalizeSlotIso(appt.timeOfAppointment);
    if (targetIso === currentIso) {
      this.movingAppt.set(null);
      this.targetSlotIso.set(null);
      this.statusMessage.set(`Kept ${this.typeLabels[appt.appointmentType]} appointment at ${this.formatSlotLabel(currentIso)}.`);
      this.focusAppointmentCard(appt.id);
      return;
    }

    const closedReason = this.calendar.closedSlotReason(targetIso, appt.appointmentType);
    if (closedReason) {
      this.statusMessage.set(`${closedReason} Press Escape to cancel.`);
      return;
    }

    if (this.calendar.hasOverlap(targetIso, appt.appointmentType, appt.id)) {
      this.statusMessage.set(
        `Conflict at ${this.formatSlotLabel(targetIso)}. Choose another slot with Arrow keys or press Escape to cancel.`
      );
      return;
    }

    this.movingAppt.set(null);
    this.targetSlotIso.set(null);
    // The calendar banner announces the result once the server has answered
    this.statusMessage.set(null);
    this.showDay.emit(targetIso.slice(0, 10));
    this.calendar.moveAppointmentOptimistic(appt.id, targetIso, this.canEditAppointment(appt));
    this.focusAppointmentCard(appt.id);
  }

  shiftAppointment(appt: CalendarAppointment, dayDelta: number, hourDelta: number): void {
    if (!this.canEditAppointment(appt)) return;
    if (this.movingAppt()?.id === appt.id) {
      this.movingAppt.set(null);
      this.targetSlotIso.set(null);
    }

    const nextIso = this.computeShiftedSlotIso(appt.timeOfAppointment, dayDelta, hourDelta);
    if (!nextIso) {
      this.statusMessage.set('Appointments must start between 9:00 and 16:00.');
      return;
    }
    const closedReason = this.calendar.closedSlotReason(nextIso, appt.appointmentType);
    if (closedReason) {
      this.statusMessage.set(closedReason);
      return;
    }

    this.statusMessage.set(null);
    this.showDay.emit(nextIso.slice(0, 10));
    this.calendar.moveAppointmentOptimistic(appt.id, nextIso, this.canEditAppointment(appt));
    this.focusAppointmentCard(appt.id);
  }

  onCancelAppointment(appt: CalendarAppointment): void {
    if (confirm(`Cancel this ${this.typeLabels[appt.appointmentType]} appointment?`)) {
      if (this.movingAppt()?.id === appt.id) {
        this.movingAppt.set(null);
        this.targetSlotIso.set(null);
      }
      this.calendar.deleteAppointmentOptimistic(appt.id, this.canEditAppointment(appt));
    }
  }

  formatSlotLabel(slotIso: string): string {
    const [date, time] = slotIso.split('T');
    return `${date} ${(time ?? '').slice(0, 5)}`;
  }

  private stepKeyboardTarget(dayDelta: number, hourDelta: number): void {
    const appt = this.movingAppt();
    const currentTarget = this.targetSlotIso();
    if (!appt || !currentTarget) return;

    const nextIso = this.computeShiftedSlotIso(currentTarget, dayDelta, hourDelta);
    if (!nextIso) {
      this.statusMessage.set(
        `Reached schedule boundary (9:00–16:00). Current target: ${this.formatSlotLabel(currentTarget)}.`
      );
      return;
    }

    this.showDay.emit(nextIso.slice(0, 10));
    this.targetSlotIso.set(nextIso);
    const closedReason = this.calendar.closedSlotReason(nextIso, appt.appointmentType);
    if (closedReason) {
      this.statusMessage.set(`Target ${this.formatSlotLabel(nextIso)} — ${closedReason}`);
      return;
    }
    const conflict = this.calendar.hasOverlap(nextIso, appt.appointmentType, appt.id);
    this.statusMessage.set(
      conflict
        ? `Target ${this.formatSlotLabel(nextIso)} — CONFLICT with another appointment. Choose another slot or press Escape to cancel.`
        : `Target ${this.formatSlotLabel(nextIso)} — available. Press Enter to confirm or Escape to cancel.`
    );
  }

  private computeShiftedSlotIso(baseIso: string, dayDelta: number, hourDelta: number): string | null {
    const current = new Date(baseIso);
    if (dayDelta !== 0) {
      current.setDate(current.getDate() + dayDelta);
      skipWeekend(current, dayDelta < 0 ? -1 : 1);
    }
    current.setHours(current.getHours() + hourDelta);

    const nextHour = current.getHours();
    if (nextHour < 9 || nextHour > 16) return null;

    return buildSlotIso(formatDate(current), nextHour);
  }

  private normalizeSlotIso(iso: string): string {
    const d = new Date(iso);
    return buildSlotIso(formatDate(d), d.getHours());
  }

  private focusAppointmentCard(appointmentId: number): void {
    afterNextRender(
      () => {
        const el = this.host.nativeElement.querySelector(
          `[data-appt-id="${appointmentId}"]`
        ) as HTMLElement | null;
        el?.focus();
      },
      { injector: this.injector }
    );
  }
}
