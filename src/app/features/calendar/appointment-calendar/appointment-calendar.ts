import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/authService';
import { CalendarAppointment, CalendarStateService } from '../../../core/services/calendar-state.service';
import { PawLoaderComponent } from '../../../shared/paw-loader/paw-loader';
import { BookingFormComponent } from '../booking-form/booking-form';
import { formatDate, nextWorkday, skipWeekend } from '../calendar-dates';
import { CalendarGridComponent } from '../calendar-grid/calendar-grid';

@Component({
  selector: 'app-appointment-calendar',
  standalone: true,
  imports: [CommonModule, FormsModule, PawLoaderComponent, BookingFormComponent, CalendarGridComponent],
  templateUrl: './appointment-calendar.html',
  styleUrl: './appointment-calendar.scss'
})
export class AppointmentCalendarComponent implements OnInit {
  readonly auth = inject(AuthService);
  readonly calendar = inject(CalendarStateService);

  readonly viewMode = signal<'week' | 'day'>('week');
  readonly anchorDate = signal<string>(nextWorkday(new Date()));
  readonly bookingDate = signal<string>(nextWorkday(new Date()));

  // Set by the grid during a keyboard move
  readonly keyboardAppt = signal<CalendarAppointment | null>(null);
  readonly keyboardStatusMessage = signal<string | null>(null);

  readonly visibleDays = computed<string[]>(() => {
    const base = new Date(this.anchorDate() + 'T00:00:00');
    if (this.viewMode() === 'day') {
      return [formatDate(base)];
    }
    // Five workdays starting at anchorDate, skipping the weekend
    return Array.from({ length: 5 }, () => {
      skipWeekend(base, 1);
      const day = formatDate(base);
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
    const nextBizDay = nextWorkday(new Date());
    this.anchorDate.set(nextBizDay);
    this.bookingDate.set(nextBizDay);
  }

  shiftRange(days: number): void {
    const current = new Date(this.visibleDays()[0] + 'T00:00:00');
    current.setDate(current.getDate() + days);
    skipWeekend(current, days < 0 ? -1 : 1);
    this.anchorDate.set(formatDate(current));
  }

  ensureDayVisible(targetDay: string): void {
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
        skipWeekend(start, -1);
      }
      this.anchorDate.set(formatDate(start));
    }
  }
}
