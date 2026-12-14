import { Routes } from '@angular/router';
import { Home } from './home/home';
import { Order } from './order/order';
import { Checkout } from './checkout/checkout';
import { Payment } from './payment/payment';
import { Confirmation } from './confirmation/confirmation';
import { Account } from './account/account';
import { MyOrders } from './my-orders/my-orders';
import { About } from './about/about';
import { Contact } from './contact/contact';

export const routes: Routes = [
    { path: '', component: Home },
    { path: 'order', component: Order },
    { path: 'checkout', component: Checkout },
    { path: 'payment', component: Payment },
    { path: 'confirmation', component: Confirmation },
    { path: 'account', component: Account },
    { path: 'my-orders', component: MyOrders },
    { path: 'about', component: About },
    { path: 'contact', component: Contact },
    { path: '**', redirectTo: '' },
];