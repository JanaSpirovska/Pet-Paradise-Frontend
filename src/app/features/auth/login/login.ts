import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/authService';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  template: `
    <main class="auth-container">
      <section class="auth-card" aria-labelledby="login-heading">
        <h1 id="login-heading">Sign in to PetParadise</h1>

        @if (auth.globalError()) {
          <div class="alert alert-warning" role="alert">
            {{ auth.globalError() }}
          </div>
        }

        @if (errorMessage()) {
          <div class="alert alert-error" role="alert">
            {{ errorMessage() }}
          </div>
        }

        <form (ngSubmit)="onSubmit()" #loginForm="ngForm">
          <div class="form-group">
            <label for="email">Email Address</label>
            <input
              id="email"
              name="email"
              type="email"
              required
              [(ngModel)]="email"
              autocomplete="email"
            />
          </div>

          <div class="form-group">
            <label for="password">Password</label>
            <input
              id="password"
              name="password"
              type="password"
              required
              [(ngModel)]="password"
              autocomplete="current-password"
            />
          </div>

          <button type="submit" [disabled]="isLoading() || loginForm.invalid">
            {{ isLoading() ? 'Signing in (waking server if idle)...' : 'Sign In' }}
          </button>
        </form>

        <div class="demo-accounts">
          <p>Quick Demo Fill:</p>
          <button type="button" (click)="fillDemo('staff@petparadise.com', 'staff123')">
            Staff Account
          </button>
          <button type="button" (click)="fillDemo('marko@example.com', 'marko123')">
            Adopter Account
          </button>
        </div>

        <p class="switch-link">
          New to PetParadise? <a routerLink="/register">Create an account</a>
        </p>
      </section>
    </main>
  `,
  styles: [`
    .auth-container { display: flex; justify-content: center; padding: 2rem 1rem; }
    .auth-card { width: 100%; max-width: 420px; padding: 2rem; border: 1px solid #ddd; border-radius: 12px; background: #fff; }
    .form-group { display: flex; flex-direction: column; gap: 0.35rem; margin-bottom: 1rem; }
    input { padding: 0.65rem; border: 1px solid #bbb; border-radius: 6px; font-size: 1rem; }
    button { width: 100%; padding: 0.75rem; border: none; border-radius: 6px; background: #2563eb; color: #fff; font-weight: 600; cursor: pointer; }
    button:disabled { opacity: 0.6; cursor: not-allowed; }
    .demo-accounts { margin-top: 1.25rem; display: flex; gap: 0.5rem; align-items: center; flex-wrap: wrap; }
    .demo-accounts button { width: auto; flex: 1; background: #4b5563; font-size: 0.85rem; padding: 0.5rem; }
    .alert { padding: 0.75rem; border-radius: 6px; margin-bottom: 1rem; }
    .alert-error { background: #fee2e2; color: #991b1b; }
    .alert-warning { background: #fef3c7; color: #92400e; }
    .switch-link { margin-top: 1rem; text-align: center; }
  `]
})
export class LoginComponent {
  auth = inject(AuthService);
  private router = inject(Router);

  email = '';
  password = '';
  isLoading = signal(false);
  errorMessage = signal<string | null>(null);

  fillDemo(email: string, password: string): void {
    this.email = email;
    this.password = password;
  }

  onSubmit(): void {
    if (!this.email || !this.password) return;
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.auth.login(this.email, this.password).subscribe({
      next: () => {
        this.isLoading.set(false);
        this.router.navigate(['/calendar']);
      },
      error: (err) => {
        this.isLoading.set(false);
        this.errorMessage.set(
          err.status === 401
            ? 'Invalid email or password.'
            : 'Could not connect to server. Please try again.'
        );
      }
    });
  }
}