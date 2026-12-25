import { Component, input } from '@angular/core';

@Component({
  selector: 'app-paw-loader',
  standalone: true,
  template: `
    <div class="paw-loader" role="status">
      <div class="paw-loader-track" aria-hidden="true">
        <span class="paw-dot">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="#0f766e">
            <ellipse cx="12" cy="15.5" rx="4.6" ry="3.8" />
            <circle cx="6.8" cy="10.2" r="2.2" />
            <circle cx="10.2" cy="7.2" r="2.3" />
            <circle cx="13.8" cy="7.2" r="2.3" />
            <circle cx="17.2" cy="10.2" r="2.2" />
          </svg>
        </span>
        <span class="paw-dot">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="#d97706">
            <ellipse cx="12" cy="15.5" rx="4.6" ry="3.8" />
            <circle cx="6.8" cy="10.2" r="2.2" />
            <circle cx="10.2" cy="7.2" r="2.3" />
            <circle cx="13.8" cy="7.2" r="2.3" />
            <circle cx="17.2" cy="10.2" r="2.2" />
          </svg>
        </span>
        <span class="paw-dot">
          <svg width="24" height="24" viewBox="0 0 24 24" fill="#6d28d9">
            <ellipse cx="12" cy="15.5" rx="4.6" ry="3.8" />
            <circle cx="6.8" cy="10.2" r="2.2" />
            <circle cx="10.2" cy="7.2" r="2.3" />
            <circle cx="13.8" cy="7.2" r="2.3" />
            <circle cx="17.2" cy="10.2" r="2.2" />
          </svg>
        </span>
      </div>
      <span>{{ message() }}</span>
      @if (hint()) {
        <small>{{ hint() }}</small>
      }
    </div>
  `
})
export class PawLoaderComponent {
  readonly message = input<string>('Waking up the shelter pups & kitties…');
  readonly hint = input<string>('');
}
