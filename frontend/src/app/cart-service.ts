import { Injectable, signal, computed } from '@angular/core';

export interface MenuItem {
    id: number;
    name: string;
    category: string;
    price: number;
}

export interface CartItem extends MenuItem {
    quantity: number;
}

@Injectable({
    providedIn: 'root'
})
export class CartService {

    items = signal<CartItem[]>([]);

    count = computed(() =>
        this.items().reduce((total, item) => total + item.quantity, 0)
    );

    subtotal = computed(() =>
        this.items().reduce((total, item) =>
            total + item.price * item.quantity, 0)
    );

    addItem(item: MenuItem) {
        const existing = this.items().find(i => i.id === item.id);

        if (existing) {
            this.items.update(items =>
                items.map(i => i.id === item.id
                    ? { ...i, quantity: i.quantity + 1 }
                    : i)
            );
        } else {
            this.items.update(items =>
                [...items, { ...item, quantity: 1 }]
            );
        }
    }

    removeItem(id: number) {
        this.items.update(items =>
            items.filter(item => item.id !== id)
        );
    }

    clearCart() {
        this.items.set([]);
    }

    menuDay = signal('');

    menuDays = signal<any[]>([]);

    tax = computed(() => this.subtotal() * 0.08);

    total = computed(() => this.subtotal() + this.tax());

    pickup = {
        name: '',
        location: '',
        time: ''
    };

    decreaseItem(id: number) {
        this.items.update(items =>
            items.map(item =>
                item.id === id
                    ? { ...item, quantity: item.quantity - 1 }
                    : item
            ).filter(item => item.quantity > 0)
        );
    }

    lastOrder = signal<any>(null);

    selectMenuDay(date: string) {
        if (this.menuDay() !== date) {
            this.menuDay.set(date);
            this.pickup.time = '';
        }
    }

    getPickupSlots() {
        for (const day of this.menuDays()) {
            if (day.date === this.menuDay()) {
                return day.slots;
            }
        }

        return [];
    }
}