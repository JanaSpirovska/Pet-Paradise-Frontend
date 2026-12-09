import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { AnimalService } from '../../../core/services/animalService';
import { AuthService } from '../../../core/services/authService';
import { Animal } from '../../../core/models/pet-paradise.models';

@Component({
  selector: 'app-animal-detail',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './animal-detail.html',
  styleUrl: './animal-detail.scss'
})
export class AnimalDetailComponent implements OnInit {
  private route = inject(ActivatedRoute);
  private animalService = inject(AnimalService);
  readonly auth = inject(AuthService);

  readonly animal = signal<Animal | null>(null);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly bannerMessage = signal<string | null>(null);

  ngOnInit(): void {
    const idParam = this.route.snapshot.paramMap.get('id');
    const id = Number(idParam);
    if (!id) {
      this.errorMessage.set('Invalid animal ID.');
      return;
    }
    this.loadAnimal(id);
  }

  loadAnimal(id: number): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.animalService.getAnimalById(id).subscribe({
      next: (data) => {
        this.animal.set(data);
        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('Could not load pet details.');
        this.isLoading.set(false);
      }
    });
  }

  onAdopt(): void {
    const pet = this.animal();
    const customerId = this.auth.customerId();
    if (!pet || !customerId || pet.status !== 'AVAILABLE') return;

    this.animalService.adoptAnimal(customerId, pet.id).subscribe({
      next: () => {
        this.animal.set({ ...pet, status: 'ADOPTED' });
        this.bannerMessage.set(`Congratulations! You adopted ${pet.animalName}.`);
      },
      error: (err) => {
        this.bannerMessage.set(
          err.status === 409
            ? `${pet.animalName} has already been adopted!`
            : 'Could not complete adoption.'
        );
      }
    });
  }
}