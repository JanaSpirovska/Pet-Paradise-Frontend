import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { EMPTY, Observable, expand, map, reduce } from 'rxjs';
import { environment } from '../../../environments/environment';
import {
  Animal,
  CustomerProfile,
  SpringPage
} from '../models/pet-paradise.models';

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

  getAllAnimals(size = 100): Observable<Animal[]> {
    return this.getAnimals(0, size).pipe(
      expand((page) =>
        page.number + 1 < page.totalPages
          ? this.getAnimals(page.number + 1, size)
          : EMPTY
      ),
      map((page) => page.content),
      reduce((animals, content) => animals.concat(content), [] as Animal[])
    );
  }

  getAnimalById(id: number): Observable<Animal> {
    return this.http.get<Animal>(`${this.baseUrl}/animals/${id}`);
  }

  createAnimal(pet: Partial<Animal>): Observable<Animal> {
    return this.http.post<Animal>(`${this.baseUrl}/animals/animals`, {
      ...pet,
      gender: pet.gender ?? 'MALE',
      friendly: pet.friendly ?? true,
      cuddly: pet.cuddly ?? true,
      status: 'AVAILABLE'
    });
  }

  updateAnimal(animal: Animal): Observable<Animal> {
    return this.http.put<Animal>(`${this.baseUrl}/animals/${animal.id}`, animal);
  }

  deleteAnimal(id: number): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/animals/${id}`);
  }

  adoptAnimal(animal: Animal): Observable<Animal> {
    return this.http.put<Animal>(`${this.baseUrl}/animals/${animal.id}`, {
      ...animal,
      status: 'ADOPTED'
    });
  }

  findMatches(profile: CustomerProfile): Observable<Animal[]> {
    return this.http.post<Animal[]>(`${this.baseUrl}/api/adoptions/matches`, profile);
  }
}