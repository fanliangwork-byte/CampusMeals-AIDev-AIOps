import { Component } from '@angular/core';
import { RouterLink } from '@angular/router';

@Component({
    selector: 'app-home',
    imports: [RouterLink],
    templateUrl: './home.html',
    styleUrl: './home.scss'
})
export class Home {

    photoIndex = 0;

    photos = [
        'images/hero-1.jpg',
        'images/hero-2.jpg',
        'images/hero-3.jpg'
    ];

    nextPhoto() {
        this.photoIndex++;

        if (this.photoIndex === this.photos.length) {
            this.photoIndex = 0;
        }
    }

    previousPhoto() {
        this.photoIndex--;

        if (this.photoIndex < 0) {
            this.photoIndex = this.photos.length - 1;
        }
    }
}