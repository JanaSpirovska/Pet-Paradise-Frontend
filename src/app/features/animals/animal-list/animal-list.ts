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
}
