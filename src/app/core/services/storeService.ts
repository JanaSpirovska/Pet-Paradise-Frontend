import { Injectable, computed, inject, linkedSignal } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable, map, tap, throwError } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Order, Product, SpringPage } from '../models/pet-paradise.models';
import { AuthService, AuthSession } from './authService';

interface ProductApiResponse extends Omit<Product, 'status'> {
  productStatus: Product['status'];
}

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

  // Resets to empty whenever the session changes, so a cart never carries over to another user
  private readonly cartState = linkedSignal<AuthSession | null, CartItem[]>({
    source: this.auth.session,
    computation: () => []
  });
  readonly cart = this.cartState.asReadonly();

  readonly totalItems = computed(() =>
    this.cartState().reduce((sum, item) => sum + item.quantity, 0)
  );

  readonly totalPrice = computed(() =>
    this.cartState().reduce((sum, item) => sum + item.product.price * item.quantity, 0)
  );

  getProducts(page = 0, size = 50): Observable<SpringPage<Product>> {
    const params = new HttpParams().set('page', page).set('size', size);
    return this.http
      .get<SpringPage<ProductApiResponse>>(`${this.baseUrl}/products/products`, { params })
      .pipe(map((pageOfProducts) => ({
        ...pageOfProducts,
        content: pageOfProducts.content.map((product) => this.toProduct(product))
      })));
  }

  createProduct(product: Omit<Product, 'id' | 'status'>): Observable<Product> {
    return this.http
      .post<ProductApiResponse>(`${this.baseUrl}/products/products`, {
        ...product,
        productStatus: product.quantity > 0 ? 'AVAILABLE' : 'OUT_OF_STOCK'
      })
      .pipe(map((createdProduct) => this.toProduct(createdProduct)));
  }

  updateProductStock(product: Product, newQuantity: number): Observable<Product> {
    const { status, ...productDetails } = product;
    return this.http
      .put<ProductApiResponse>(`${this.baseUrl}/products/${product.id}`, {
        ...productDetails,
        quantity: Math.max(0, newQuantity),
        productStatus: status
      })
      .pipe(map((updatedProduct) => this.toProduct(updatedProduct)));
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

  updateCartQuantity(productId: number, delta: number): void {
    this.cartState.update((items) =>
      items
        .map((item) => {
          if (item.product.id !== productId) return item;
          const nextQty = Math.min(item.product.quantity, item.quantity + delta);
          return { ...item, quantity: nextQty };
        })
        .filter((item) => item.quantity > 0)
    );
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

  private toProduct(product: ProductApiResponse): Product {
    const { productStatus, ...productDetails } = product;
    return { ...productDetails, status: productStatus };
  }
}
