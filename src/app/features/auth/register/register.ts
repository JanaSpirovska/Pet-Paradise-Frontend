import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService, RegisterRequest } from '../../../core/services/authService';
import { SPECIES_OPTIONS } from '../../../core/models/pet-paradise.models';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  templateUrl: './register.html',
  styleUrl: './register.scss'
})
export class RegisterComponent {
  private auth = inject(AuthService);
  private router = inject(Router);

  readonly speciesOptions = SPECIES_OPTIONS;

  form: RegisterRequest = {
    name: '',
    email: '',
    password: '',
    role: 'ADOPTER',
    hasYard: false,
    activityLevel: 'MEDIUM',
    hasKids: false,
    preferredSpecies: 'DOG'
  };

  isLoading = signal(false);
  errorMessage = signal<string | null>(null);

  onSubmit(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.auth.register({ ...this.form, role: 'ADOPTER' }).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigate(['/calendar']);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(
          err.status === 409 ? 'That email is already registered.' : 'Registration failed. Please check all fields.'
        );
      }
    });
  }
}
