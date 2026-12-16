import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { Avistamiento, Reporte } from '../core/models';
import { nombreCompleto } from '../core/utils';
import { MapLinkComponent } from './map-link.component';

/** Avistamientos de un reporte. Solo muestra el nombre de quien reporta, nunca sus datos de contacto. */
@Component({
  selector: 'app-sightings-list',
  imports: [DatePipe, MapLinkComponent],
  template: `
    @if (report().avistamientos.length) {
      <div class="list">
        @for (a of report().avistamientos; track a.id) {
          <div class="sighting">
            <div class="place"><app-map-link [punto]="a.lugar" /></div>
            <div class="muted">{{ a.fecha | date: 'dd/MM/yyyy HH:mm' }}</div>
            <div>Reportó: {{ reportero(a) }}</div>
            @if (a.observaciones) {
              <div>{{ a.observaciones }}</div>
            }
            @for (foto of a.fotos; track foto.id) {
              <img [src]="foto.src" alt="Fotografía del avistamiento" />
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
  readonly report = input.required<Reporte>();
  protected reportero(a: Avistamiento): string {
    return nombreCompleto(a) || 'Anónimo';
  }
}
