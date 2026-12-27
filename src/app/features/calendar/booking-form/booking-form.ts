import { Component, inject, model } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../../core/services/authService';
import { AppointmentType, CalendarStateService } from '../../../core/services/calendar-state.service';
import { SLOT_HOURS, buildSlotIso } from '../calendar-dates';

@Component({
  selector: 'app-booking-form',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './booking-form.html',
  styleUrl: './booking-form.scss'
})
export class BookingFormComponent {
  private readonly auth = inject(AuthService);
  private readonly calendar = inject(CalendarStateService);

  // Two-way, because the calendar's Today button also resets the booking date
  readonly date = model.required<string>();
  readonly hours = SLOT_HOURS;
  hour = 11;
  type: AppointmentType = 'VET';

  onBook(): void {
    const customerId = this.auth.customerId();
    if (!customerId) return;
    if (!this.date()) {
      this.calendar.bannerMessage.set('Please choose a date first.');
      return;
    }
    const slotIso = buildSlotIso(this.date(), Number(this.hour));
    const closedReason = this.calendar.closedSlotReason(slotIso, this.type);
    if (closedReason) {
      this.calendar.bannerMessage.set(closedReason);
      return;
    }
    this.calendar.createAppointment(slotIso, this.type, customerId);
  }
}
