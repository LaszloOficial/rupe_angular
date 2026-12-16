import { Component, computed, input } from '@angular/core';
import { Punto } from '../core/models';
import { formatPunto, mapUrl } from '../core/utils';

/** Coordenadas con enlace a OpenStreetMap (se abre solo si la persona hace clic). */
@Component({
  selector: 'app-map-link',
  template: `<a
    [href]="url()"
    target="_blank"
    rel="noopener"
    [attr.aria-label]="'Ver ' + text() + ' en el mapa'"
    >{{ text() }} ↗</a
  >`,
  styles: `
    a {
      color: var(--link);
    }
  `,
})
export class MapLinkComponent {
  readonly punto = input.required<Punto>();
  protected readonly text = computed(() => formatPunto(this.punto()));
  protected readonly url = computed(() => mapUrl(this.punto()));
}
