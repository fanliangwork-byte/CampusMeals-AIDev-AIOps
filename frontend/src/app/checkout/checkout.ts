import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { CartService } from '../cart-service';

@Component({
    selector: 'app-checkout',
    imports: [FormsModule, RouterLink],
    templateUrl: './checkout.html',
    styleUrl: './checkout.scss'
})
export class Checkout {

    constructor(
        public cartService: CartService,
        private router: Router
    ) {}

    proceedToPayment(f: NgForm) {
        if (f.invalid) {
            alert('Please complete the pickup information.');
            return;
        }

        if (this.cartService.count() === 0) {
            alert('Your cart is empty.');
            return;
        }

        this.router.navigate(['/payment']);
    }
}