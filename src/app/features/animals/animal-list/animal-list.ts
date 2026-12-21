import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AnimalService } from '../../../core/services/animalService';
import { AuthService } from '../../../core/services/authService';
import { Animal, SPECIES_OPTIONS, Species } from '../../../core/models/pet-paradise.models';

@Component({
  selector: 'app-animal-list',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './animal-list.html',
  styleUrl: './animal-list.scss'
})
export class AnimalListComponent implements OnInit {
  private animalService = inject(AnimalService);
  readonly auth = inject(AuthService);

  readonly speciesOptions = SPECIES_OPTIONS;
  readonly animals = signal<Animal[]>([]);
  readonly speciesFilter = signal<'ALL' | Species>('ALL');
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly actionBanner = signal<string | null>(null);
  readonly showAddModal = signal<boolean>(false);
  readonly editingAnimalId = signal<number | null>(null);
  readonly savingAnimalId = signal<number | null>(null);
  readonly deletingAnimalId = signal<number | null>(null);

  readonly filteredAnimals = computed(() => {
    const filter = this.speciesFilter();
    return this.animals().filter(
      (a) => a.status !== 'DELETED' && (filter === 'ALL' || a.species === filter)
    );
  });

  ngOnInit(): void {
    this.loadAnimals();
  }

  loadAnimals(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.animalService.getAnimals(0, 50).subscribe({
      next: (page) => {
        this.animals.set(page.content);
        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('Could not load animals from the shelter server.');
        this.isLoading.set(false);
      }
    });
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
