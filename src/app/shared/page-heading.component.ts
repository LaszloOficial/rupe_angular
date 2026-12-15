import { Component, input } from '@angular/core';

@Component({
  selector: 'app-page-heading',
  template: `
    <div class="heading">
      <h2>{{ title() }}</h2>
      <p>{{ subtitle() }}</p>
    </div>
  `,
  styles: `
    .heading {
      margin-bottom: 22px;
    }
    h2 {
      color: var(--heading);
      margin: 0 0 7px;
      font-size: 25px;
    }
    p {
      color: var(--muted);
      margin: 0;
      font-size: 14px;
    }
  `,
})
export class PageHeadingComponent {
  readonly title = input.required<string>();
  readonly subtitle = input.required<string>();
}
