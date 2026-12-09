import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin } from 'rxjs';
import { AnalyticsService } from '../../../core/services/analyticsService';
import { AuditEntry, BreedReport } from '../../../core/models/pet-paradise.models';

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './analytics.html',
  styleUrl: './analytics.scss'
})
export class AnalyticsComponent implements OnInit {
  private analyticsService = inject(AnalyticsService);

  readonly breedReports = signal<BreedReport[]>([]);
  readonly auditLogs = signal<AuditEntry[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.loadAnalytics();
  }

  loadAnalytics(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      breeds: this.analyticsService.getAdoptionsByBreed(),
      logs: this.analyticsService.getAuditLogs()
    }).subscribe({
      next: ({ breeds, logs }) => {
        this.breedReports.set(breeds);
        this.auditLogs.set(logs);
        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('Could not load shelter analytics (requires STAFF role).');
        this.isLoading.set(false);
      }
    });
  }
}
