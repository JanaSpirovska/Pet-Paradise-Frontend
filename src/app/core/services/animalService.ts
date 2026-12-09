import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Animal, CustomerProfile, SpringPage } from '../models/pet-paradise.models';

@Injectable({
  providedIn: 'root'
})
export class AnimalService {
  private http = inject(HttpClient);
  private readonly baseUrl = environment.apiUrl;

  getAnimals(page = 0, size = 20): Observable<SpringPage<Animal>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<SpringPage<Animal>>(`${this.baseUrl}/animals/animals`, { params });
  }

  getAnimalById(id: number): Observable<Animal> {
    return this.http.get<Animal>(`${this.baseUrl}/animals/${id}`);
  }

  findMatches(profile: CustomerProfile): Observable<Animal[]> {
    return this.http.post<Animal[]>(`${this.baseUrl}/api/adoptions/matches`, profile);
  }
  
  adoptAnimal(customerId: number, animalId: number): Observable<unknown> {
    return this.http.post(`${this.baseUrl}/api/adoptions`, {
      customerId,
      animalId
    });
  }

   createAnimal(newAnimal: Omit<Animal, 'id' | 'status'>): Observable<Animal> {
    return this.http.post<Animal>(`${this.baseUrl}/animals/animals`, {
      ...newAnimal,
      status: 'AVAILABLE'
    });
  }

}