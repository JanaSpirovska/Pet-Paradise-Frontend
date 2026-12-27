import {
  Component,
  ElementRef,
  Injector,
  OnInit,
  afterNextRender,
  computed,
  inject,
  signal
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/authService';
import {
  AppointmentType,
  CLOSING_HOUR,
  CalendarAppointment,
  CalendarStateService
} from '../../../core/services/calendar-state.service';
import { PawLoaderComponent } from '../../../shared/paw-loader/paw-loader';

@Component({
  selector: 'app-appointment-calendar',
  standalone: true,
  imports: [CommonModule, FormsModule, PawLoaderComponent],
  templateUrl: './appointment-calendar.html',
  styleUrl: './appointment-calendar.scss'
})
export class AppointmentCalendarComponent implements OnInit {
  private readonly host = inject(ElementRef<HTMLElement>);
  private readonly injector = inject(Injector);

  readonly auth = inject(AuthService);
  readonly calendar = inject(CalendarStateService);

  readonly viewMode = signal<'week' | 'day'>('week');
  readonly anchorDate = signal<string>(this.nextWorkday(new Date()));
  readonly draggedAppt = signal<CalendarAppointment | null>(null);
  readonly hoverSlotIso = signal<string | null>(null);

  // Keyboard reschedule state (Enter/Space to enter move mode, Arrow keys to preview, Enter to confirm, Escape to cancel)
  readonly keyboardAppt = signal<CalendarAppointment | null>(null);
  readonly keyboardTargetSlotIso = signal<string | null>(null);
  readonly keyboardStatusMessage = signal<string | null>(null);

  // Quick booking form state
  newDate = this.nextWorkday(new Date());
  newHour = 11;
  newType: AppointmentType = 'VET';
  readonly typeLabels: Record<AppointmentType, string> = {
    VET: 'Vet Checkup',
    GROOMING: 'Grooming',
    MEET_AND_GREET: 'Meet & Greet'
  };
  readonly hours = Array.from({ length: 8 }, (_, index) => index + 9);

  readonly visibleDays = computed<string[]>(() => {
    const base = new Date(this.anchorDate() + 'T00:00:00');
    if (this.viewMode() === 'day') {
      return [this.formatDate(base)];
    }
    // Five workdays starting at anchorDate, skipping the weekend
    return Array.from({ length: 5 }, () => {
      this.skipWeekend(base, 1);
      const day = this.formatDate(base);
      base.setDate(base.getDate() + 1);
      return day;
    });
  });

  // Not shown after a failed load, or while a keyboard move previews another week
  readonly showEmptyMessage = computed<boolean>(() => {
    if (this.calendar.errorMessage() || this.keyboardAppt()) return false;
    const days = this.visibleDays();
    return !this.calendar
      .appointments()
      .some((appt) => !appt.deletedAt && days.includes(appt.timeOfAppointment.slice(0, 10)));
  });

  ngOnInit(): void {
    this.calendar.loadAppointments(this.auth.isStaff());
  }

  // A cleared date input sends an empty value, so the last valid date stays in use
  onAnchorDateChange(date: string): void {
    if (date) this.anchorDate.set(date);
  }

  jumpToToday(): void {
    const nextBizDay = this.nextWorkday(new Date());
    this.anchorDate.set(nextBizDay);
    this.newDate = nextBizDay;
  }

  shiftRange(days: number): void {
    const current = new Date(this.visibleDays()[0] + 'T00:00:00');
    current.setDate(current.getDate() + days);
    this.skipWeekend(current, days < 0 ? -1 : 1);
    this.anchorDate.set(this.formatDate(current));
  }

  private nextWorkday(d: Date): string {
    const copy = new Date(d);
    this.skipWeekend(copy, 1);
    return this.formatDate(copy);
  }

  // Moves a weekend date to the nearest workday in the given direction
  private skipWeekend(date: Date, step: 1 | -1): void {
    while (date.getDay() === 0 || date.getDay() === 6) {
      date.setDate(date.getDate() + step);
    }
  }

  private isWeekend(dateStr: string): boolean {
    const day = new Date(dateStr.slice(0, 10) + 'T00:00:00').getDay();
    return day === 0 || day === 6; // 0 = Sunday, 6 = Saturday
  }

  // Why this service can never use a slot, whatever else is booked; null when it is open
  private closedSlotReason(slotIso: string, type: AppointmentType): string | null {
    if (this.isWeekend(slotIso)) {
      return 'Shelter is closed on weekends. Please choose Monday–Friday.';
    }
    if (new Date(slotIso).getTime() <= Date.now()) {
      return 'That time has already passed. Please choose a future slot.';
    }
    if (this.calendar.endsAfterClosing(slotIso, type)) {
      const minutes = this.calendar.getDurationMinutes(type);
      return `${this.typeLabels[type]} takes ${minutes} minutes and would run past closing time (${CLOSING_HOUR}:00). Please choose an earlier slot.`;
    }
    return null;
  }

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
    const closedReason = this.closedSlotReason(targetSlotIso, appt.appointmentType);
    if (closedReason) {
      this.calendar.bannerMessage.set(closedReason);
      return;
    }

    this.calendar.moveAppointmentOptimistic(appt.id, targetSlotIso, this.canEditAppointment(appt));
  }

  isMovingWithKeyboard(appt: CalendarAppointment): boolean {
    return this.keyboardAppt()?.id === appt.id;
  }

  isSlotPreview(slotIso: string): boolean {
    if (this.keyboardAppt() && this.keyboardTargetSlotIso() === slotIso) {
      return !this.isSlotConflict(slotIso);
    }
    return this.hoverSlotIso() === slotIso && !this.isSlotConflict(slotIso);
  }

  isSlotConflict(slotIso: string): boolean {
    const kbdAppt = this.keyboardAppt();
    if (kbdAppt && this.keyboardTargetSlotIso() === slotIso) {
      return this.isSlotBlocked(slotIso, kbdAppt);
    }
    const dragging = this.draggedAppt();
    if (!dragging || this.hoverSlotIso() !== slotIso) return false;
    return this.isSlotBlocked(slotIso, dragging);
  }

  private isSlotBlocked(slotIso: string, appt: CalendarAppointment): boolean {
    return (
      this.closedSlotReason(slotIso, appt.appointmentType) !== null ||
      this.calendar.hasOverlap(slotIso, appt.appointmentType, appt.id)
    );
  }

  isKeyboardTarget(slotIso: string): boolean {
    return this.keyboardAppt() !== null && this.keyboardTargetSlotIso() === slotIso;
  }

  getCardAriaLabel(appt: CalendarAppointment): string {
    const base = `${this.typeLabels[appt.appointmentType]} appointment at ${appt.timeOfAppointment}`;
    if (!this.canEditAppointment(appt)) {
      return `${base}. Read-only.`;
    }
    if (this.isMovingWithKeyboard(appt)) {
      return `${base}. Moving mode active. Target ${this.keyboardTargetSlotIso() ?? appt.timeOfAppointment}. Use Arrow keys to choose a slot, Enter to confirm, Escape to cancel.`;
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
    this.keyboardAppt.set(appt);
    this.keyboardTargetSlotIso.set(normalizedIso);
    this.keyboardStatusMessage.set(
      `Moving ${this.typeLabels[appt.appointmentType]} appointment from ${this.formatSlotLabel(normalizedIso)}. Use Arrow keys to select a slot, Enter to confirm, or Escape to cancel.`
    );
  }

  cancelKeyboardMove(): void {
    const appt = this.keyboardAppt();
    if (!appt) return;
    this.keyboardAppt.set(null);
    this.keyboardTargetSlotIso.set(null);
    this.keyboardStatusMessage.set(`Cancelled moving ${this.typeLabels[appt.appointmentType]} appointment.`);
    this.focusAppointmentCard(appt.id);
  }

  confirmKeyboardMove(): void {
    const appt = this.keyboardAppt();
    const targetIso = this.keyboardTargetSlotIso();
    if (!appt || !targetIso) return;

    const currentIso = this.normalizeSlotIso(appt.timeOfAppointment);
    if (targetIso === currentIso) {
      this.keyboardAppt.set(null);
      this.keyboardTargetSlotIso.set(null);
      this.keyboardStatusMessage.set(`Kept ${this.typeLabels[appt.appointmentType]} appointment at ${this.formatSlotLabel(currentIso)}.`);
      this.focusAppointmentCard(appt.id);
      return;
    }

    const closedReason = this.closedSlotReason(targetIso, appt.appointmentType);
    if (closedReason) {
      this.keyboardStatusMessage.set(`${closedReason} Press Escape to cancel.`);
      return;
    }

    if (this.calendar.hasOverlap(targetIso, appt.appointmentType, appt.id)) {
      this.keyboardStatusMessage.set(
        `Conflict at ${this.formatSlotLabel(targetIso)}. Choose another slot with Arrow keys or press Escape to cancel.`
      );
      return;
    }

    this.keyboardAppt.set(null);
    this.keyboardTargetSlotIso.set(null);
    // The calendar banner announces the result once the server has answered
    this.keyboardStatusMessage.set(null);
    this.ensureDayVisible(targetIso.slice(0, 10));
    this.calendar.moveAppointmentOptimistic(appt.id, targetIso, this.canEditAppointment(appt));
    this.focusAppointmentCard(appt.id);
  }

  shiftAppointment(appt: CalendarAppointment, dayDelta: number, hourDelta: number): void {
    if (!this.canEditAppointment(appt)) return;
    if (this.keyboardAppt()?.id === appt.id) {
      this.keyboardAppt.set(null);
      this.keyboardTargetSlotIso.set(null);
    }

    const nextIso = this.computeShiftedSlotIso(appt.timeOfAppointment, dayDelta, hourDelta);
    if (!nextIso) {
      this.keyboardStatusMessage.set('Appointments must start between 9:00 and 16:00.');
      return;
    }
    const closedReason = this.closedSlotReason(nextIso, appt.appointmentType);
    if (closedReason) {
      this.keyboardStatusMessage.set(closedReason);
      return;
    }

    this.keyboardStatusMessage.set(null);
    this.ensureDayVisible(nextIso.slice(0, 10));
    this.calendar.moveAppointmentOptimistic(appt.id, nextIso, this.canEditAppointment(appt));
    this.focusAppointmentCard(appt.id);
  }

  onCancelAppointment(appt: CalendarAppointment): void {
    if (confirm(`Cancel this ${this.typeLabels[appt.appointmentType]} appointment?`)) {
      if (this.keyboardAppt()?.id === appt.id) {
        this.keyboardAppt.set(null);
        this.keyboardTargetSlotIso.set(null);
      }
      this.calendar.deleteAppointmentOptimistic(appt.id, this.canEditAppointment(appt));
    }
  }

  onBookAppointment(): void {
    const customerId = this.auth.customerId();
    if (!customerId) return;
    if (!this.newDate) {
      this.calendar.bannerMessage.set('Please choose a date first.');
      return;
    }
    const slotIso = this.buildSlotIso(this.newDate, Number(this.newHour));
    const closedReason = this.closedSlotReason(slotIso, this.newType);
    if (closedReason) {
      this.calendar.bannerMessage.set(closedReason);
      return;
    }
    this.calendar.createAppointment(slotIso, this.newType, customerId);
  }

  formatSlotLabel(slotIso: string): string {
    const [date, time] = slotIso.split('T');
    return `${date} ${(time ?? '').slice(0, 5)}`;
  }

  private stepKeyboardTarget(dayDelta: number, hourDelta: number): void {
    const appt = this.keyboardAppt();
    const currentTarget = this.keyboardTargetSlotIso();
    if (!appt || !currentTarget) return;

    const nextIso = this.computeShiftedSlotIso(currentTarget, dayDelta, hourDelta);
    if (!nextIso) {
      this.keyboardStatusMessage.set(
        `Reached schedule boundary (9:00–16:00). Current target: ${this.formatSlotLabel(currentTarget)}.`
      );
      return;
    }

    this.ensureDayVisible(nextIso.slice(0, 10));
    this.keyboardTargetSlotIso.set(nextIso);
    const closedReason = this.closedSlotReason(nextIso, appt.appointmentType);
    if (closedReason) {
      this.keyboardStatusMessage.set(`Target ${this.formatSlotLabel(nextIso)} — ${closedReason}`);
      return;
    }
    const conflict = this.calendar.hasOverlap(nextIso, appt.appointmentType, appt.id);
    this.keyboardStatusMessage.set(
      conflict
        ? `Target ${this.formatSlotLabel(nextIso)} — CONFLICT with another appointment. Choose another slot or press Escape to cancel.`
        : `Target ${this.formatSlotLabel(nextIso)} — available. Press Enter to confirm or Escape to cancel.`
    );
  }

  private computeShiftedSlotIso(baseIso: string, dayDelta: number, hourDelta: number): string | null {
    const current = new Date(baseIso);
    if (dayDelta !== 0) {
      current.setDate(current.getDate() + dayDelta);
      this.skipWeekend(current, dayDelta < 0 ? -1 : 1);
    }
    current.setHours(current.getHours() + hourDelta);

    const nextHour = current.getHours();
    if (nextHour < 9 || nextHour > 16) return null;

    return this.buildSlotIso(this.formatDate(current), nextHour);
  }

  private normalizeSlotIso(iso: string): string {
    const d = new Date(iso);
    return this.buildSlotIso(this.formatDate(d), d.getHours());
  }

  private ensureDayVisible(targetDay: string): void {
    const visible = this.visibleDays();
    if (visible.includes(targetDay)) return;

    if (this.viewMode() === 'day') {
      this.anchorDate.set(targetDay);
      return;
    }

    if (targetDay < visible[0]) {
      this.anchorDate.set(targetDay);
    } else if (targetDay > visible[visible.length - 1]) {
      // Start four workdays earlier so the target becomes the last visible day
      const start = new Date(targetDay + 'T00:00:00');
      for (let i = 0; i < 4; i++) {
        start.setDate(start.getDate() - 1);
        this.skipWeekend(start, -1);
      }
      this.anchorDate.set(this.formatDate(start));
    }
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

  private formatDate(d: Date): string {
    const y = d.getFullYear();
    const m = (d.getMonth() + 1).toString().padStart(2, '0');
    const day = d.getDate().toString().padStart(2, '0');
    return `${y}-${m}-${day}`;
  }
}