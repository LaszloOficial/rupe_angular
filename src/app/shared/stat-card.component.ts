import { Component, input } from '@angular/core';

@Component({
  selector: 'app-stat-card',
  template: `
    <div class="card-label">{{ label() }}</div>
    <div class="card-value">{{ value() }}</div>
    <div class="card-detail">{{ detail() }}</div>
  `,
  styles: `
    :host {
      display: block;
      flex: 1;
      min-width: 130px;
      background: var(--surface);
      border: 1px solid var(--border);
      border-radius: 12px;
      padding: 20px;
    }
    .card-label {
      color: var(--muted);
      font-size: 13px;
    }
    .card-value {
      color: var(--heading);
      font-size: 28px;
      font-weight: 700;
      margin: 8px 0;
    }
    .card-detail {
      color: var(--muted);
      font-size: 12px;
    }
  `,
})
export class StatCardComponent {
  readonly label = input.required<string>();
  readonly value = input.required<number | string>();
  readonly detail = input.required<string>();
}
