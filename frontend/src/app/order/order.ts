import { Component, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { CartService, MenuItem } from '../cart-service';

@Component({
  selector: 'app-order',
  imports: [RouterLink],
  templateUrl: './order.html',
  styleUrl: './order.scss'
})
export class Order {

  menu = signal<MenuItem[]>([]);

  categories = [
    'Appetizers',
    'Soups',
    'Main Courses',
    'Sides',
    'Desserts',
    'Drinks'
  ];

  constructor(
    private http: HttpClient,
    public cartService: CartService
  ) {
    this.http.get<MenuItem[]>('http://localhost:3000/api/menu')
      .subscribe(data => {
        this.menu.set(data);
      });

    this.http.get<any[]>('http://localhost:3000/api/menu-days')
      .subscribe(data => {
        this.cartService.menuDays.set(data);

        const selected = data.find(day =>
          day.date === this.cartService.menuDay()
          && day.slots.length > 0
        );

        if (!selected) {
          const available = data.find(day =>
            day.slots.length > 0
          );

          if (available) {
            this.cartService.selectMenuDay(available.date);
          }
        }
      });
  }

  getItems(category: string) {
    return this.menu().filter(item => item.category === category);
  }

  addItem(item: MenuItem) {
    this.cartService.addItem(item);
  }

  scrollToCategory(index: number) {
    const section = document.getElementById('category-' + index);

    if (section) {
      section.scrollIntoView();
    }
  }

  getQuantity(id: number) {
    const item = this.cartService.items().find(i => i.id === id);

    if (item) {
      return item.quantity;
    }

    return 0;
  }
}