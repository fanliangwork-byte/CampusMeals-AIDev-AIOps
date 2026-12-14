import { Injectable, signal } from '@angular/core';

@Injectable({
    providedIn: 'root'
})
export class AccountService {

    session = signal<any>(null);

    signOut() {
        this.session.set(null);
    }
}