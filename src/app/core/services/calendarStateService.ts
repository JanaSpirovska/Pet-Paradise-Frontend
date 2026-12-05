  loadAppointments(isStaff: boolean): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    if (isStaff) {
      this.http
        .get<{ content: CalendarAppointment[] }>(`${environment.apiUrl}/appointments/appointments?size=100`)
        .subscribe({
          next: (page) => {
            this.appointments.set(page.content);
            this.isLoading.set(false);
          },
          error: () => {
            this.errorMessage.set('Failed to load shelter schedule.');
            this.isLoading.set(false);
          }
        });
    } else {
      this.http
        .get<CalendarAppointment[]>(`${environment.apiUrl}/appointments/my`)
        .subscribe({
          next: (list) => {
            this.appointments.set(list);
            this.isLoading.set(false);
          },
          error: () => {
            this.errorMessage.set('Failed to load your appointments.');
            this.isLoading.set(false);
          }
        });
    }
  }
