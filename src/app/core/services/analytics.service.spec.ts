import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AnalyticsService } from './analyticsService';
import { environment } from '../../../environments/environment';

describe('AnalyticsService', () => {
  let service: AnalyticsService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AnalyticsService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('1. fetches adoptions-by-breed report from GET /report/adoptions-by-breed', () => {
    let reportResult: unknown;
    service.getAdoptionsByBreed().subscribe((res) => {
      reportResult = res;
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/report/adoptions-by-breed?size=100`);
    expect(req.request.method).toBe('GET');
    req.flush([
      { breed: 'Golden Retriever', count: 3 },
      { breed: 'British Shorthair', count: 2 }
    ]);

    expect(Array.isArray(reportResult)).toBe(true);
    expect((reportResult as { breed: string; count: number }[]).length).toBe(2);
  });

  it('2. fetches system audit logs from GET /api/audit, newest first', () => {
    let logsResult: unknown;
    service.getAuditLogs().subscribe((res) => {
      logsResult = res;
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/api/audit?sort=timestamp,desc`);
    expect(req.request.method).toBe('GET');
    req.flush([
      { id: 1, action: 'ADOPTION', details: 'Max adopted', timestamp: '2026-12-23T11:00:00' }
    ]);

    expect(Array.isArray(logsResult)).toBe(true);
    expect((logsResult as { action: string }[])[0].action).toBe('ADOPTION');
  });
});
