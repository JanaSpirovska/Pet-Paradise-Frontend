import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Order, Product, SpringPage } from '../models/pet-paradise.models';
import { AuthService } from './authService';

export interface CartItem {
  product: Product;
  quantity: number;
}

@Injectable({
  providedIn: 'root'
})
export class StoreService {
  private http = inject(HttpClient);
  private auth = inject(AuthService);
  private readonly baseUrl = environment.apiUrl;

  private readonly cartState = signal<CartItem[]>([]);
  readonly cart = this.cartState.asReadonly();

  readonly totalItems = computed(() =>
    this.cartState().reduce((sum, item) => sum + item.quantity, 0)
  );

  readonly totalPrice = computed(() =>
    this.cartState().reduce((sum, item) => sum + item.product.price * item.quantity, 0)
  );

  getProducts(page = 0, size = 50): Observable<SpringPage<Product>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<SpringPage<Product>>(`${this.baseUrl}/products/products`, { params });
  }

  createProduct(product: Partial<Product>): Observable<Product> {
    return this.http.post<Product>(`${this.baseUrl}/products/products`, {
      ...product,
      status: (product.quantity ?? 0) > 0 ? 'AVAILABLE' : 'OUT_OF_STOCK'
    });
  }

  updateProductStock(product: Product, newQuantity: number): Observable<Product> {
    return this.http.put<Product>(`${this.baseUrl}/products/${product.id}`, {
      ...product,
      quantity: Math.max(0, newQuantity)
    });
  }

  addToCart(product: Product): void {
    if (product.quantity <= 0 || product.status === 'DELETED') return;

    this.cartState.update((items) => {
      const existing = items.find((i) => i.product.id === product.id);
      if (existing) {
        const cappedQty = Math.min(product.quantity, existing.quantity + 1);
        return items.map((i) =>
          i.product.id === product.id ? { ...i, quantity: cappedQty } : i
        );
      }
      return [...items, { product, quantity: 1 }];
    });
  }

  removeFromCart(productId: number): void {
    this.cartState.update((items) => items.filter((i) => i.product.id !== productId));
  }

  clearCart(): void {
    this.cartState.set([]);
  }

  placeOrder(): Observable<void> {
    const customerId = this.auth.customerId();
    if (!customerId) {
      return throwError(() => new Error('No logged-in customer ID found.'));
    }

    const payload: Record<number, number> = {};
    for (const item of this.cartState()) {
      payload[item.product.id] = item.quantity;
    }

    const params = new HttpParams().set('customerId', customerId);
    return this.http
      .post(`${this.baseUrl}/orders`, payload, { params, responseType: 'text' })
      .pipe(
        tap(() => this.clearCart()),
        map(() => undefined)
      );
  }

  getMyOrders(page = 0, size = 20): Observable<SpringPage<Order>> {
    const customerId = this.auth.customerId();
    if (!customerId) {
      return throwError(() => new Error('No logged-in customer ID found.'));
    }

    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<SpringPage<Order>>(
      `${this.baseUrl}/orders/customer/${customerId}`,
      { params }
    );
  }

  getAllOrders(page = 0, size = 50): Observable<SpringPage<Order>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http.get<SpringPage<Order>>(`${this.baseUrl}/orders`, { params });
  }

  shipOrder(orderId: number): Observable<Order> {
    return this.http.put<Order>(`${this.baseUrl}/orders/${orderId}/ship`, {});
  }
}
