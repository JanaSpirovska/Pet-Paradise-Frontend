import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { AuditEntry, BreedReport } from '../models/pet-paradise.models';

@Injectable({
  providedIn: 'root'
})
export class AnalyticsService {
  private http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  getAdoptionsByBreed(): Observable<BreedReport[]> {
    // The report is paginated; 100 is the largest page the server returns
    return this.http.get<BreedReport[]>(`${this.baseUrl}/report/adoptions-by-breed`, {
      params: { size: 100 }
    });
  }

  getAuditLogs(): Observable<AuditEntry[]> {
    // The log is paginated, so ask for the newest entries first
    return this.http.get<AuditEntry[]>(`${this.baseUrl}/api/audit`, {
      params: { sort: 'timestamp,desc' }
    });
  }
}