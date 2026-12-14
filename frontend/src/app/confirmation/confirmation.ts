import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';
import { CartService } from '../cart-service';

@Component({
  selector: 'app-confirmation',
  imports: [RouterLink],
  templateUrl: './confirmation.html',
  styleUrl: './confirmation.scss'
})
export class Confirmation {

  order: any;

  constructor(public cartService: CartService) {
    this.order = this.cartService.lastOrder();
  }
}