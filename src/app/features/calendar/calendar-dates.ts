// Start hours of the bookable slots: 9:00 to 16:00
export const SLOT_HOURS = Array.from({ length: 8 }, (_, index) => index + 9);

export function formatDate(d: Date): string {
  const y = d.getFullYear();
  const m = (d.getMonth() + 1).toString().padStart(2, '0');
  const day = d.getDate().toString().padStart(2, '0');
  return `${y}-${m}-${day}`;
}

export function buildSlotIso(day: string, hour: number): string {
  return `${day}T${hour.toString().padStart(2, '0')}:00:00`;
}

// Moves a weekend date to the nearest workday in the given direction
export function skipWeekend(date: Date, step: 1 | -1): void {
  while (date.getDay() === 0 || date.getDay() === 6) {
    date.setDate(date.getDate() + step);
  }
}

export function nextWorkday(d: Date): string {
  const copy = new Date(d);
  skipWeekend(copy, 1);
  return formatDate(copy);
}
