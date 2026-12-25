import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../../core/services/authService';
import { StoreService } from '../../../core/services/storeService';
import { Order } from '../../../core/models/pet-paradise.models';
import { PawLoaderComponent } from '../../../shared/paw-loader/paw-loader';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule, RouterLink, PawLoaderComponent],
  templateUrl: './orders.html',
  styleUrl: './orders.scss'
})
export class OrdersComponent implements OnInit {
  private store = inject(StoreService);
  readonly auth = inject(AuthService);

  readonly orders = signal<Order[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly bannerMessage = signal<string | null>(null);
  readonly shippingOrderId = signal<number | null>(null);
  readonly expandedOrderId = signal<number | null>(null);

  toggleOrderDetails(orderId: number): void {
    this.expandedOrderId.update((current) => (current === orderId ? null : orderId));
  }

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    const request$ = this.auth.isStaff()
      ? this.store.getAllOrders(0, 50)
      : this.store.getMyOrders(0, 20);

    request$.subscribe({
      next: (res) => {
        const list = Array.isArray(res) ? res : res.content;
        this.orders.set(list);
        this.isLoading.set(false);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.getLoadErrorMessage(error));
        this.isLoading.set(false);
      }
    });
  }

  canShip(order: Order): boolean {
    return (
      this.auth.isStaff() &&
      order.shippingStatus !== 'SHIPPED' &&
      order.shippingStatus !== 'DELIVERED'
    );
  }

  onShipOrder(order: Order): void {
    if (!this.canShip(order) || this.shippingOrderId() !== null) return;

    this.bannerMessage.set(null);
    this.errorMessage.set(null);
    this.shippingOrderId.set(order.id);

    this.store.shipOrder(order.id).subscribe({
      next: (updated) => {
        this.orders.update((list) =>
          list.map((o) =>
            o.id === order.id
              ? {
                  ...o,
                  ...updated,
                  shippingStatus: updated?.shippingStatus ?? 'SHIPPED'
                }
              : o
          )
        );
        this.bannerMessage.set(`Order #${order.id} marked as shipped.`);
        this.shippingOrderId.set(null);
      },
      error: (error: unknown) => {
        this.errorMessage.set(this.getShipErrorMessage(error, order.id));
        this.shippingOrderId.set(null);
      }
    });
  }

  orderTotal(order: Order): number {
    return (order.orderItems ?? []).reduce(
      (total, item) => total + item.quantity * item.product.price,
      0
    );
  }

  private getLoadErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Could not load order history.';
    }

    if (error.status === 404) {
      return 'The order history endpoint was not found. Please check the backend route.';
    }

    return error.status === 0
      ? 'Could not reach the server while loading order history.'
      : `Could not load order history (HTTP ${error.status}).`;
  }

  private getShipErrorMessage(error: unknown, orderId: number): string {
    if (!(error instanceof HttpErrorResponse)) {
      return `Could not ship order #${orderId}.`;
    }
    return error.status === 0
      ? `Could not reach the server while shipping order #${orderId}.`
      : `Could not ship order #${orderId} (HTTP ${error.status}).`;
  }
}
