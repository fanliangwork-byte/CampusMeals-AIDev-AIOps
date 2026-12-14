import { Component } from '@angular/core';
import { FormsModule, NgForm } from '@angular/forms';
import { HttpClient } from '@angular/common/http';
import { RouterLink } from '@angular/router';
import { AccountService } from '../account-service';
import { CartService } from '../cart-service';

@Component({
  selector: 'app-account',
  imports: [FormsModule, RouterLink],
  templateUrl: './account.html',
  styleUrl: './account.scss'
})
export class Account {

  isSignUp = false;

  constructor(
    private http: HttpClient,
    public accountService: AccountService,
    public cartService: CartService
  ) { }

  onFormSubmit(f: NgForm) {

    if (f.invalid) {
      alert('Please complete all fields.');
      return;
    }

    if (this.isSignUp) {

      this.http.post(
        'http://localhost:3000/api/signup',
        f.value
      ).subscribe({
        next: () => {
          alert('Account created. Please sign in.');
          this.isSignUp = false;
          f.resetForm();
        },
        error: err => {
          alert(err.error.message);
        }
      });

    } else {

      this.http.post(
        'http://localhost:3000/api/signin',
        f.value
      ).subscribe({
        next: data => {
          f.resetForm();
          this.accountService.session.set(data);
        },
        error: err => {
          alert(err.error.message);
        }
      });

    }
  }
}