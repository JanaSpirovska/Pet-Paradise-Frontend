import { Component, OnInit, inject, signal } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { StoreService } from '../../../core/services/storeService';
import { Order } from '../../../core/models/pet-paradise.models';

@Component({
  selector: 'app-orders',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './orders.html',
  styleUrl: './orders.scss' 
})
export class OrdersComponent implements OnInit {
  private store = inject(StoreService);

  readonly orders = signal<Order[]>([]);
  readonly isLoading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);

  ngOnInit(): void {
    this.loadOrders();
  }

  loadOrders(): void {
    this.isLoading.set(true);
    this.errorMessage.set(null);

    this.store.getMyOrders(0, 20).subscribe({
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

  orderTotal(order: Order): number {
    return (order.orderItems ?? []).reduce(
      (total, item) => total + item.quantity * item.product.price,
      0
    );
  }

  private getLoadErrorMessage(error: unknown): string {
    if (!(error instanceof HttpErrorResponse)) {
      return 'Could not load your order history.';
    }

    if (error.status === 404) {
      return 'The order history endpoint was not found. Please check the backend route.';
    }

    return error.status === 0
      ? 'Could not reach the server while loading your order history.'
      : `Could not load your order history (HTTP ${error.status}).`;
  }
}
