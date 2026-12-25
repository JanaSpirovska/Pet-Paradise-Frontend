import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AnimalService } from '../../../core/services/animalService';
import { Animal, CustomerProfile, SPECIES_OPTIONS } from '../../../core/models/pet-paradise.models';
import { PetAvatarComponent } from '../../../shared/pet-avatar/pet-avatar';
import { PawLoaderComponent } from '../../../shared/paw-loader/paw-loader';

@Component({
  selector: 'app-matcher',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, PetAvatarComponent, PawLoaderComponent],
  templateUrl: './matcher.html',
  styleUrl: './matcher.scss'
})
export class MatcherComponent {
  private animalService = inject(AnimalService);

  readonly speciesOptions = SPECIES_OPTIONS;

  profile: CustomerProfile = {
    hasYard: false,
    activityLevel: 'MEDIUM',
    hasKids: false,
    preferredSpecies: null
  };

  readonly matches = signal<Animal[]>([]);
  readonly hasSearched = signal<boolean>(false);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  onFindMatches(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.animalService.findMatches(this.profile).subscribe({
      next: (results) => {
        this.matches.set(results);
        this.hasSearched.set(true);
        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('Could not run pet matcher. Please try again.');
        this.isLoading.set(false);
      }
    });
  }
}