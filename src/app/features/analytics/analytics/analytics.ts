import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { forkJoin, map } from 'rxjs';
import { AnalyticsService } from '../../../core/services/analyticsService';
import { AuditEntry, BreedReport } from '../../../core/models/pet-paradise.models';
import { PawLoaderComponent } from '../../../shared/paw-loader/paw-loader';

@Component({
  selector: 'app-analytics',
  standalone: true,
  imports: [CommonModule, PawLoaderComponent],
  templateUrl: './analytics.html',
  styleUrl: './analytics.scss'
})
export class AnalyticsComponent implements OnInit {
  private analyticsService = inject(AnalyticsService);

  readonly breedReports = signal<BreedReport[]>([]);
  readonly auditLogs = signal<AuditEntry[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  readonly totalAdoptions = computed(() =>
    this.breedReports().reduce((sum, row) => sum + row.count, 0)
  );
  readonly maxBreedCount = computed(() =>
    Math.max(1, ...this.breedReports().map((row) => row.count))
  );
  readonly topBreed = computed(() => {
    const list = this.breedReports();
    if (list.length === 0) return '—';
    return [...list].sort((a, b) => b.count - a.count)[0].breed;
  });

  barWidthPercent(count: number): number {
    return Math.round((count / this.maxBreedCount()) * 100);
  }

  ngOnInit(): void {
    this.loadAnalytics();
  }

  loadAnalytics(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    forkJoin({
      breeds: this.analyticsService.getAdoptionsByBreed(),
      logs: this.analyticsService.getAuditLogs()
    }).pipe(
      map(({ breeds, logs }) => ({
        breeds: this.extractPageContent(breeds, this.isBreedReport),
        logs: this.extractPageContent(logs, this.isAuditEntry)
      }))
    ).subscribe({
      next: ({ breeds, logs }) => {
        this.breedReports.set(breeds);
        this.auditLogs.set(logs);
        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('Could not load shelter analytics or audit log. Check staff access and try again.');
        this.isLoading.set(false);
      }
    });
  }

  private extractPageContent<T>(
    response: unknown,
    isEntry: (entry: unknown) => entry is T
  ): T[] {
    let entries: unknown[];
    if (Array.isArray(response)) {
      entries = response;
    } else if (
      typeof response === 'object' &&
      response !== null &&
      'content' in response &&
      Array.isArray(response.content)
    ) {
      entries = response.content;
    } else {
      throw new Error('The analytics API returned an unexpected response.');
    }

    if (!entries.every(isEntry)) {
      throw new Error('The analytics API returned invalid entries.');
    }
    return entries;
  }

  private isBreedReport(entry: unknown): entry is BreedReport {
    return typeof entry === 'object' &&
      entry !== null &&
      'breed' in entry &&
      typeof entry.breed === 'string' &&
      'count' in entry &&
      typeof entry.count === 'number';
  }

  private isAuditEntry(entry: unknown): entry is AuditEntry {
    return typeof entry === 'object' &&
      entry !== null &&
      'id' in entry &&
      typeof entry.id === 'number' &&
      'action' in entry &&
      typeof entry.action === 'string' &&
      'entityType' in entry &&
      typeof entry.entityType === 'string' &&
      'entityId' in entry &&
      typeof entry.entityId === 'number' &&
      'timestamp' in entry &&
      typeof entry.timestamp === 'string';
  }
}
