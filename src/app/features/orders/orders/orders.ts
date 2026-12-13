import { Component, OnInit, inject, signal } from '@angular/core';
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
      next: (res: any) => {
        const list = Array.isArray(res) ? res : (res?.content ?? []);
        this.orders.set(list);
        this.isLoading.set(false);
      },
      error: (err) => {
        this.errorMessage.set(
          err.status === 404
            ? 'No orders found for your account.'
            : 'Could not load your order history.'
        );
        this.isLoading.set(false);
      }
    });
  }
}
