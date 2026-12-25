import { TestBed } from '@angular/core/testing';
import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { AnimalService } from './animalService';
import { Animal, CustomerProfile } from '../models/pet-paradise.models';
import { environment } from '../../../environments/environment';

describe('AnimalService', () => {
  let service: AnimalService;
  let httpMock: HttpTestingController;

  const sampleAnimal: Animal = {
    id: 1,
    species: 'DOG',
    breed: 'Golden Retriever',
    animalName: 'Max',
    age: 2,
    gender: 'MALE',
    goodWithKids: true,
    energyLevel: 'HIGH',
    cuddly: true,
    friendly: true,
    requiresYard: true,
    status: 'AVAILABLE'
  };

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

  it('1. marks an animal as ADOPTED via PUT /animals/{id}', () => {
    let updatedStatus: string | undefined;
    service.adoptAnimal(sampleAnimal).subscribe((res) => {
      updatedStatus = res.status;
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/animals/1`);
    expect(req.request.method).toBe('PUT');
    expect(req.request.body.status).toBe('ADOPTED');
    req.flush({ ...sampleAnimal, status: 'ADOPTED' });

    expect(updatedStatus).toBe('ADOPTED');
  });

  it('2. sends lifestyle profile to POST /api/adoptions/matches in findMatches', () => {
    const profile: CustomerProfile = {
      hasYard: true,
      activityLevel: 'HIGH',
      hasKids: true,
      preferredSpecies: 'DOG'
    };

    let matchedAnimals: Animal[] = [];
    service.findMatches(profile).subscribe((res) => {
      matchedAnimals = res;
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/api/adoptions/matches`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual(profile);
    req.flush([sampleAnimal]);

    expect(matchedAnimals.length).toBe(1);
    expect(matchedAnimals[0].animalName).toBe('Max');
  });

  it('3. aggregates multiple paginated pages in getAllAnimals', () => {
    let allPets: Animal[] = [];
    service.getAllAnimals(1).subscribe((res) => {
      allPets = res;
    });

    const page0 = httpMock.expectOne(`${environment.apiUrl}/animals/animals?page=0&size=1`);
    page0.flush({
      content: [sampleAnimal],
      number: 0,
      size: 1,
      totalElements: 2,
      totalPages: 2
    });

    const page1 = httpMock.expectOne(`${environment.apiUrl}/animals/animals?page=1&size=1`);
    page1.flush({
      content: [{ ...sampleAnimal, id: 2, animalName: 'Luna', species: 'CAT' }],
      number: 1,
      size: 1,
      totalElements: 2,
      totalPages: 2
    });

    expect(allPets.length).toBe(2);
    expect(allPets.map((a) => a.animalName)).toEqual(['Max', 'Luna']);
  });

  it('4. sets default gender, friendly, cuddly, and AVAILABLE status on createAnimal', () => {
    service.createAnimal({ species: 'RABBIT', breed: 'Holland Lop', animalName: 'Clover', age: 1 }).subscribe();

    const req = httpMock.expectOne(`${environment.apiUrl}/animals/animals`);
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      species: 'RABBIT',
      breed: 'Holland Lop',
      animalName: 'Clover',
      age: 1,
      gender: 'MALE',
      friendly: true,
      cuddly: true,
      status: 'AVAILABLE'
    });
    req.flush({ ...sampleAnimal, id: 9, animalName: 'Clover' });
  });

  it('5. sends DELETE request to /animals/{id} on deleteAnimal', () => {
    let completed = false;
    service.deleteAnimal(1).subscribe(() => {
      completed = true;
    });

    const req = httpMock.expectOne(`${environment.apiUrl}/animals/1`);
    expect(req.request.method).toBe('DELETE');
    req.flush(null);

    expect(completed).toBe(true);
  });
});