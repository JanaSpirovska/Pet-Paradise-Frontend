import { Injectable, inject } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  AnimalHealthRecord,
  NewAnimalHealthRecord
} from '../models/animal-health-record.model';

@Injectable({
  providedIn: 'root'
})
export class AnimalHealthRecordService {
  private http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  getRecords(animalId: number): Observable<AnimalHealthRecord[]> {
    return this.http.get<AnimalHealthRecord[]>(
      `${this.baseUrl}/animals/${animalId}/health-records`
    );
  }

  createRecord(
    animalId: number,
    record: NewAnimalHealthRecord
  ): Observable<AnimalHealthRecord> {
    return this.http.post<AnimalHealthRecord>(
      `${this.baseUrl}/animals/${animalId}/health-records`,
      record
    );
  }
}
