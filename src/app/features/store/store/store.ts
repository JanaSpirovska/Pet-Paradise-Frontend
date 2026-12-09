import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { StoreService } from '../../../core/services/storeService';
import { AuthService } from '../../../core/services/authService';
import { Product } from '../../../core/models/pet-paradise.models';

@Component({
  selector: 'app-store',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './store.html',
  styleUrl: './store.scss'
})
export class StoreComponent implements OnInit {
  readonly store = inject(StoreService);
  readonly auth = inject(AuthService);
  private router = inject(Router);

  readonly products = signal<Product[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly isCheckingOut = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly bannerMessage = signal<string | null>(null);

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
    const nextQty = Math.max(0, product.quantity + delta);
    this.store.updateProductStock(product, nextQty).subscribe({
      next: (updated) => {
        this.products.update((list) =>
          list.map((p) => (p.id === updated.id ? updated : p))
        );
        this.bannerMessage.set(`Updated ${updated.name} stock to ${updated.quantity}.`);
      },
      error: () => {
        this.bannerMessage.set(`Failed to update stock for ${product.name}.`);
      }
    });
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
      error: () => {
        this.isCheckingOut.set(false);
        this.bannerMessage.set('Checkout failed—one or more items may be out of stock.');
      }
    });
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