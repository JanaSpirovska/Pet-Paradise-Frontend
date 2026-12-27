import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { of } from 'rxjs';
import { AnimalService } from '../../../core/services/animalService';
import { AuthService } from '../../../core/services/authService';
import { Animal } from '../../../core/models/pet-paradise.models';
import { AnimalListComponent } from './animal-list';

describe('AnimalListComponent', () => {
  it('saves the chosen gender and refuses a negative age for a new animal', async () => {
    // Copied because the form clears its fields after saving
    const saved: Partial<Animal>[] = [];
    const createAnimal = (pet: Partial<Animal>) => {
      saved.push({ ...pet });
      return of({ ...pet, id: 1, status: 'AVAILABLE' });
    };
    await TestBed.configureTestingModule({
      imports: [AnimalListComponent],
      providers: [
        provideRouter([]),
        { provide: AnimalService, useValue: { getAllAnimals: () => of([]), createAnimal } },
        { provide: AuthService, useValue: { isStaff: signal(true), customerId: signal(1) } }
      ]
    }).compileComponents();

    const fixture = TestBed.createComponent(AnimalListComponent);
    fixture.componentInstance.showAddModal.set(true);
    fixture.detectChanges();
    await fixture.whenStable();

    const page = fixture.nativeElement as HTMLElement;
    const fill = (selector: string, value: string, eventName: string) => {
      const field = page.querySelector<HTMLInputElement | HTMLSelectElement>(selector)!;
      field.value = value;
      field.dispatchEvent(new Event(eventName));
    };
    fill('#pet-name', 'Luna', 'input');
    fill('#pet-breed', 'Siamese', 'input');
    fill('#pet-gender', 'FEMALE', 'change');

    const saveButton = page.querySelector<HTMLButtonElement>('.staff-form button[type="submit"]')!;
    fill('#pet-age', '-3', 'input');
    fixture.detectChanges();
    expect(saveButton.disabled).toBe(true);
    fill('#pet-age', '2', 'input');
    fixture.detectChanges();
    expect(saveButton.disabled).toBe(false);

    page.querySelector('.staff-form')!.dispatchEvent(new Event('submit'));

    expect(saved).toEqual([expect.objectContaining({ animalName: 'Luna', gender: 'FEMALE' })]);
  });
});
