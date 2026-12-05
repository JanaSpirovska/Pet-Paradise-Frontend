import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AnimalService } from '../../../core/services/animal.service';
import { Animal, Species } from '../../../core/models/pet-paradise.models';

@Component({
  selector: 'app-animal-list',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './animal-list.html',
  styleUrl: './animal-list.scss'
})
export class AnimalListComponent implements OnInit {
  private animalService = inject(AnimalService);

  readonly animals = signal<Animal[]>([]);
  readonly speciesFilter = signal<'ALL' | Species>('ALL');
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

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
}
