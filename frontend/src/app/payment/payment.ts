import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { CartService } from '../cart-service';
import { AccountService } from '../account-service';

@Component({
  selector: 'app-payment',
  imports: [FormsModule, RouterLink],
  templateUrl: './payment.html',
  styleUrl: './payment.scss'
})
export class Payment {

  paymentMethod = '';

  methods = [
    'Credit / Debit Card',
    'PayPal',
    'Venmo',
    'Zelle',
    'Bank Transfer',
    'Apple Pay / Google Pay'
  ];

  constructor(
    public cartService: CartService,
    private http: HttpClient,
    private router: Router,
    public accountService: AccountService
  ) { }

  submitOrder() {
    if (!this.accountService.session()) {
      alert('Please sign in before placing your order.');
      this.router.navigate(['/account']);
      return;
    }
    if (!this.paymentMethod) {
      alert('Please choose a payment method.');
      return;
    }

    if (this.cartService.count() === 0) {
      alert('Your cart is empty.');
      return;
    }

    const order = {
      items: this.cartService.items(),
      menuDay: this.cartService.menuDay(),
      pickup: this.cartService.pickup,
      paymentMethod: this.paymentMethod
    };

    this.http.post('http://localhost:3000/api/orders', order, {
      headers: {
        Authorization: 'Bearer ' + this.accountService.session().token
      }
    }).subscribe({
      next: data => {
        this.cartService.lastOrder.set(data);
        this.cartService.clearCart();
        this.router.navigate(['/confirmation']);
      },
      error: err => {
        console.log(err);
        alert(err.error?.message || 'Unable to submit order.');
      }
    });
  }
}