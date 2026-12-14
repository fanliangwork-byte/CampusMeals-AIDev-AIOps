import { Component, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { AccountService } from '../account-service';

@Component({
  selector: 'app-my-orders',
  imports: [RouterLink],
  templateUrl: './my-orders.html',
  styleUrl: './my-orders.scss'
})
export class MyOrders {

  orders = signal<any[]>([]);
  selectedId = '';

  constructor(
    private http: HttpClient,
    public accountService: AccountService
  ) {
    if (this.accountService.session()) {
      this.loadOrders();
    }
  }

  loadOrders() {
    this.http.get<any[]>('http://localhost:3000/api/orders', {
      headers: {
        Authorization: 'Bearer ' + this.accountService.session().token
      }
    }).subscribe({
      next: data => {
        this.orders.set(data);
      },
      error: () => {
        alert('Unable to load orders. Please sign in again.');
      }
    });
  }

  viewDetails(id: string) {
    this.selectedId = id;
  }

  completeOrder(id: string) {
    this.http.put(
      'http://localhost:3000/api/orders/' + id + '/complete',
      {},
      {
        headers: {
          Authorization: 'Bearer ' +
            this.accountService.session().token
        }
      }
    ).subscribe({
      next: () => {
        this.loadOrders();
      },
      error: () => {
        alert('Unable to update order.');
      }
    });
  }
}