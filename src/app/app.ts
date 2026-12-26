import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from './core/services/authService';
import { StoreService } from './core/services/storeService';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './app.html',
  styleUrl: './app.scss'
})
export class App {
  readonly auth = inject(AuthService);
  readonly store = inject(StoreService);
  private router = inject(Router);

  onLogout(): void {
    this.auth.logout('You have been signed out.');
    this.router.navigate(['/login']);
  }

  dismissGlobalError(): void {
    this.auth.setGlobalError(null);
  }
}
