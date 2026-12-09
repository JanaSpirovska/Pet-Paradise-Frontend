import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AnimalService } from '../../../core/services/animalService';
import { AuthService } from '../../../core/services/authService';
import { Animal, Species } from '../../../core/models/pet-paradise.models';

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

  readonly animals = signal<Animal[]>([]);
  readonly speciesFilter = signal<'ALL' | Species>('ALL');
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly actionBanner = signal<string | null>(null);
  readonly showAddModal = signal<boolean>(false);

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
    const customerId = this.auth.customerId();
    if (!customerId || animal.status !== 'AVAILABLE') return;

    this.actionBanner.set(null);
    this.animalService.adoptAnimal(customerId, animal.id).subscribe({
      next: () => {
        this.animals.update((list) =>
          list.map((a) => (a.id === animal.id ? { ...a, status: 'ADOPTED' } : a))
        );
        this.actionBanner.set(`Congratulations! You adopted ${animal.animalName}.`);
      },
      error: (err) => {
        this.actionBanner.set(
          err.status === 409
            ? `${animal.animalName} was just adopted by someone else!`
            : `Could not complete adoption for ${animal.animalName}.`
        );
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
}
