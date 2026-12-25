import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AnimalService } from '../../../core/services/animalService';
import { AuthService } from '../../../core/services/authService';
import {
  Animal,
  EnergyLevel,
  SPECIES_OPTIONS,
  Species
} from '../../../core/models/pet-paradise.models';
import { PetAvatarComponent } from '../../../shared/pet-avatar/pet-avatar';
import { PawLoaderComponent } from '../../../shared/paw-loader/paw-loader';

@Component({
  selector: 'app-animal-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PetAvatarComponent, PawLoaderComponent],
  templateUrl: './animal-list.html',
  styleUrl: './animal-list.scss'
})
export class AnimalListComponent implements OnInit {
  private animalService = inject(AnimalService);
  readonly auth = inject(AuthService);

  readonly speciesOptions = SPECIES_OPTIONS;
  readonly animals = signal<Animal[]>([]);
  readonly speciesFilter = signal<'ALL' | Species>('ALL');
  readonly searchTerm = signal('');
  readonly minAgeFilter = signal('');
  readonly maxAgeFilter = signal('');
  readonly energyFilter = signal<'ALL' | EnergyLevel>('ALL');
  readonly kidsFilter = signal(false);
  readonly yardFilter = signal<'ALL' | 'YES' | 'NO'>('ALL');
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly actionBanner = signal<string | null>(null);
  readonly showAddModal = signal<boolean>(false);
  readonly editingAnimalId = signal<number | null>(null);
  readonly savingAnimalId = signal<number | null>(null);
  readonly deletingAnimalId = signal<number | null>(null);

  readonly filteredAnimals = computed(() => {
    const filter = this.speciesFilter();
    const query = this.searchTerm().trim().toLowerCase();
    const minAgeText = this.minAgeFilter();
    const maxAgeText = this.maxAgeFilter();
    const minAge = minAgeText ? Number(minAgeText) : null;
    const maxAge = maxAgeText ? Number(maxAgeText) : null;
    const energy = this.energyFilter();
    const goodWithKids = this.kidsFilter();
    const yard = this.yardFilter();

    return this.animals().filter(
      (animal) =>
        animal.status !== 'DELETED' &&
        (filter === 'ALL' || animal.species === filter) &&
        (!query ||
          animal.animalName.toLowerCase().includes(query) ||
          animal.breed.toLowerCase().includes(query)) &&
        (minAge === null || (Number.isFinite(minAge) && animal.age >= minAge)) &&
        (maxAge === null || (Number.isFinite(maxAge) && animal.age <= maxAge)) &&
        (energy === 'ALL' || animal.energyLevel === energy) &&
        (!goodWithKids || animal.goodWithKids) &&
        (yard === 'ALL' || animal.requiresYard === (yard === 'YES'))
    );
  });

  ngOnInit(): void {
    this.loadAnimals();
  }

  loadAnimals(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.animalService.getAllAnimals().subscribe({
      next: (animals) => {
        this.animals.set(animals);
        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('Could not load animals from the shelter server.');
        this.isLoading.set(false);
      }
    });
  }

  resetFilters(): void {
    this.speciesFilter.set('ALL');
    this.searchTerm.set('');
    this.minAgeFilter.set('');
    this.maxAgeFilter.set('');
    this.energyFilter.set('ALL');
    this.kidsFilter.set(false);
    this.yardFilter.set('ALL');
  }

  onAdopt(animal: Animal): void {
  if (!this.auth.customerId() || animal.status !== 'AVAILABLE') return;

  this.actionBanner.set(null);
  this.animalService.adoptAnimal(animal).subscribe({
    next: (updated) => {
      this.animals.update((list) =>
        list.map((a) => (a.id === animal.id ? updated : a))
      );
      this.actionBanner.set(`Congratulations! You adopted ${animal.animalName}.`);
    },
    error: () => {
      this.actionBanner.set(`Could not complete adoption for ${animal.animalName}.`);
    }
  });
}

   newPet = {
    animalName: '',
    species: 'DOG' as Species,
    breed: '',
    age: 1,
    gender: 'MALE' as 'MALE' | 'FEMALE',
    energyLevel: 'MEDIUM' as 'LOW' | 'MEDIUM' | 'HIGH',
    goodWithKids: true,
    friendly: true,
    cuddly: true,
    requiresYard: false
  };

  onCreatePet(): void {
    if (!this.newPet.animalName || !this.newPet.breed) return;

    this.animalService.createAnimal(this.newPet).subscribe({
      next: (created) => {
        this.animals.update((list) => [created, ...list]);
        this.showAddModal.set(false);
        this.actionBanner.set(`Added ${created.animalName} to the shelter directory.`);
        this.newPet.animalName = '';
        this.newPet.breed = '';
      },
      error: () => {
        this.actionBanner.set('Failed to add new animal.');
      }
    });
  }

  startEditing(animal: Animal): void {
    if (animal.status !== 'AVAILABLE') return;
    this.showAddModal.set(false);
    this.actionBanner.set(null);
    this.editingAnimalId.set(animal.id);
    this.editPet = {
      animalName: animal.animalName,
      species: animal.species,
      breed: animal.breed,
      age: animal.age,
      gender: animal.gender,
      goodWithKids: animal.goodWithKids,
      energyLevel: animal.energyLevel,
      cuddly: animal.cuddly,
      friendly: animal.friendly,
      requiresYard: animal.requiresYard,
    };
  }

  cancelEditing(): void {
    this.editingAnimalId.set(null);
  }

  onUpdateAnimal(animal: Animal): void {
    if (animal.status !== 'AVAILABLE') return;
    this.savingAnimalId.set(animal.id);
    this.actionBanner.set(null);

    this.animalService.updateAnimal({ ...animal, ...this.editPet }).subscribe({
      next: (updated) => {
        this.animals.update((list) =>
          list.map((current) => (current.id === updated.id ? updated : current))
        );
        this.editingAnimalId.set(null);
        this.savingAnimalId.set(null);
        this.actionBanner.set(`Updated ${updated.animalName}.`);
      },
      error: () => {
        this.savingAnimalId.set(null);
        this.actionBanner.set(`Could not update ${animal.animalName}. Please try again.`);
      }
    });
  }

  onDeleteAnimal(animal: Animal): void {
    if (
      animal.status !== 'AVAILABLE' ||
      !confirm(`Remove ${animal.animalName} from the shelter directory? This will mark the animal as deleted.`)
    ) {
      return;
    }

    this.deletingAnimalId.set(animal.id);
    this.actionBanner.set(null);
    this.animalService.deleteAnimal(animal.id).subscribe({
      next: () => {
        this.animals.update((list) =>
          list.map((current) =>
            current.id === animal.id ? { ...current, status: 'DELETED' } : current
          )
        );
        this.deletingAnimalId.set(null);
        this.actionBanner.set(`${animal.animalName} was removed from the directory.`);
      },
      error: () => {
        this.deletingAnimalId.set(null);
        this.actionBanner.set(`Could not remove ${animal.animalName}. Please try again.`);
      }
    });
  }

  editPet: Omit<Animal, 'id' | 'status'> = {
    animalName: '',
    species: 'DOG',
    breed: '',
    age: 0,
    gender: 'MALE',
    goodWithKids: false,
    energyLevel: 'MEDIUM',
    cuddly: false,
    friendly: false,
    requiresYard: false
  };
}
