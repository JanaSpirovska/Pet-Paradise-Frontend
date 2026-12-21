import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting
} from '@angular/common/http/testing';
import { AnimalService } from './animalService';
import { Animal } from '../models/pet-paradise.models';
import { environment } from '../../../environments/environment';

describe('AnimalService', () => {
  let service: AnimalService;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(), provideHttpClientTesting()]
    });
    service = TestBed.inject(AnimalService);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => {
    httpMock.verify();
  });

  it('loads every catalog page before returning animals for directory filters', () => {
    let loadedAnimals: Animal[] | undefined;
    service.getAllAnimals().subscribe((animals) => {
      loadedAnimals = animals;
    });

    httpMock.expectOne((request) =>
      request.url === `${environment.apiUrl}/animals/animals` &&
      request.params.get('page') === '0' &&
      request.params.get('size') === '100'
    ).flush({
      content: [createAnimal(1)],
      totalElements: 101,
      totalPages: 2,
      number: 0,
      size: 100
    });

    httpMock.expectOne((request) =>
      request.url === `${environment.apiUrl}/animals/animals` &&
      request.params.get('page') === '1' &&
      request.params.get('size') === '100'
    ).flush({
      content: [createAnimal(2)],
      totalElements: 101,
      totalPages: 2,
      number: 1,
      size: 100
    });

    expect(loadedAnimals?.map((animal) => animal.id)).toEqual([1, 2]);
  });
});

function createAnimal(id: number): Animal {
  return {
    id,
    animalName: `Pet ${id}`,
    species: 'DOG',
    breed: 'Mixed',
    age: 2,
    gender: 'FEMALE',
    goodWithKids: true,
    energyLevel: 'MEDIUM',
    cuddly: true,
    friendly: true,
    requiresYard: false,
    status: 'AVAILABLE'
  };
}
