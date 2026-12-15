import { Component, input } from '@angular/core';
import { Report } from '../core/models';

@Component({
  selector: 'app-sightings-list',
  template: `
    @if (report().sightings.length) {
      <div class="list">
        @for (s of report().sightings; track s.id) {
          <div class="sighting">
            <div class="place">{{ s.place }}</div>
            <div class="muted">Fecha: {{ s.date }}</div>
            <div>Reportó: {{ s.reporter }}</div>
            @if (s.notes) {
              <div>{{ s.notes }}</div>
            }
            @if (s.photo) {
              <img [src]="s.photo" alt="Fotografía del avistamiento" />
            }
          </div>
        }
      </div>
    } @else {
      <span class="muted empty">Sin avistamientos</span>
    }
  `,
  styles: `
    .list {
      display: flex;
      flex-direction: column;
      gap: 9px;
      min-width: 180px;
    }
    .sighting {
      background: var(--surface-2);
      padding: 10px;
      border-radius: 8px;
      font-size: 12px;
      display: flex;
      flex-direction: column;
      gap: 4px;
    }
    .place {
      font-weight: 700;
      color: var(--heading);
    }
    img {
      width: 130px;
      height: 95px;
      object-fit: cover;
      margin-top: 4px;
      border-radius: 6px;
    }
    .empty {
      font-size: 13px;
    }
  `,
})
export class SightingsListComponent {
  readonly report = input.required<Report>();
}
