import { Component, OnInit, computed, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { EMPTY, Observable, Subject, catchError, concatMap, tap } from 'rxjs';
import { StoreService } from '../../../core/services/storeService';
import { AuthService } from '../../../core/services/authService';
import { Product, ProductCategory } from '../../../core/models/pet-paradise.models';
import { PawLoaderComponent } from '../../../shared/paw-loader/paw-loader';

@Component({
  selector: 'app-store',
  standalone: true,
  imports: [CommonModule, FormsModule, PawLoaderComponent],
  templateUrl: './store.html',
  styleUrl: './store.scss'
})
export class StoreComponent implements OnInit {
  readonly store = inject(StoreService);
  readonly auth = inject(AuthService);
  private router = inject(Router);

  readonly categoryOptions: ReadonlyArray<{ value: 'ALL' | ProductCategory; label: string }> = [
    { value: 'ALL', label: 'All' },
    { value: 'FOOD', label: 'Food' },
    { value: 'TOY', label: 'Toys' },
    { value: 'ACCESSORY', label: 'Accessories' },
    { value: 'CLOTHING_ITEM', label: 'Clothing' },
    { value: 'PET_FURNITURE', label: 'Furniture' },
    { value: 'PET_HABITAT', label: 'Habitats' }
  ];

  readonly products = signal<Product[]>([]);
  readonly selectedCategory = signal<'ALL' | ProductCategory>('ALL');
  readonly searchTerm = signal<string>('');
  readonly filteredProducts = computed(() => {
    const cat = this.selectedCategory();
    const q = this.searchTerm().trim().toLowerCase();
    return this.products().filter((p) => {
      if (cat !== 'ALL' && p.category !== cat) return false;
      if (!q) return true;
      return p.name.toLowerCase().includes(q) || p.description.toLowerCase().includes(q);
    });
  });

  readonly isLoading = signal<boolean>(false);
  readonly isCheckingOut = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly bannerMessage = signal<string | null>(null);

  // One stock change is saved at a time, so quick clicks add up instead of overwriting each other
  private readonly stockChanges = new Subject<{ productId: number; delta: number }>();

  constructor() {
    this.stockChanges
      .pipe(concatMap(({ productId, delta }) => this.saveStockChange(productId, delta)))
      .subscribe();
  }

  formatCategory(cat: ProductCategory): string {
    return cat.replace('_', ' ');
  }

  ngOnInit(): void {
    this.loadProducts();
  }

  loadProducts(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.store.getProducts(0, 50).subscribe({
      next: (page) => {
        this.products.set(page.content.filter((p) => p.status !== 'DELETED'));
        this.isLoading.set(false);
      },
      error: () => {
        this.errorMessage.set('Could not load pet supply catalog.');
        this.isLoading.set(false);
      }
    });
  }

  onAdjustStock(product: Product, delta: number): void {
    this.stockChanges.next({ productId: product.id, delta });
  }

  private saveStockChange(productId: number, delta: number): Observable<Product> {
    // Read here, not on click, so it includes the changes saved just before this one
    const product = this.products().find((p) => p.id === productId);
    if (!product || product.quantity + delta < 0) return EMPTY;

    return this.store.updateProductStock(product, product.quantity + delta).pipe(
      tap((updated) => {
        this.products.update((list) =>
          list.map((p) => (p.id === updated.id ? updated : p))
        );
        this.bannerMessage.set(`Updated ${updated.name} stock to ${updated.quantity}.`);
      }),
      catchError(() => {
        this.bannerMessage.set(`Failed to update stock for ${product.name}.`);
        return EMPTY;
      })
    );
  }

  onCheckout(): void {
    if (this.store.totalItems() === 0) return;
    this.isCheckingOut.set(true);
    this.bannerMessage.set(null);

    this.store.placeOrder().subscribe({
      next: () => {
        this.isCheckingOut.set(false);
        this.router.navigate(['/orders']);
      },
      error: (error: unknown) => {
        this.isCheckingOut.set(false);
        this.bannerMessage.set(this.getCheckoutErrorMessage(error));
      }
    });
  }

  private getCheckoutErrorMessage(error: unknown): string {
    if (error instanceof HttpErrorResponse) {
      const serverMessage = this.getServerErrorMessage(error.error);
      if (serverMessage) {
        return `Checkout failed: ${serverMessage} (HTTP ${error.status}).`;
      }

      return error.status === 0
        ? 'Checkout failed: Could not reach the server. Please try again.'
        : `Checkout failed: The server returned HTTP ${error.status}.`;
    }

    return error instanceof Error
      ? `Checkout failed: ${error.message}`
      : 'Checkout failed because of an unexpected error.';
  }

  private getServerErrorMessage(body: unknown): string | null {
    if (typeof body === 'string' && body.trim()) {
      return body.trim();
    }

    if (
      typeof body === 'object' &&
      body !== null &&
      'message' in body &&
      typeof body.message === 'string'
    ) {
      return body.message;
    }

    return null;
  }

  readonly showAddProduct = signal<boolean>(false);
  newProduct = {
    name: '',
    description: '',
    category: 'FOOD' as Product['category'],
    price: 15,
    quantity: 10
  };

  onCreateProduct(): void {
    if (!this.newProduct.name) return;

    this.store.createProduct(this.newProduct).subscribe({
      next: (created) => {
        this.products.update((list) => [created, ...list]);
        this.showAddProduct.set(false);
        this.bannerMessage.set(`Added "${created.name}" to the store.`);
        this.newProduct.name = '';
        this.newProduct.description = '';
      },
      error: () => {
        this.bannerMessage.set('Failed to create product.');
      }
    });
  }
}