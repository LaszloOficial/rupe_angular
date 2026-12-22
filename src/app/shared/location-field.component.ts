import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  forwardRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import type * as Leaflet from 'leaflet';
import { direccionEnLineas, direccionEnUnaLinea } from '../core/geocoding';
import { CDMX, MAP_ATTRIBUTION_HTML, TILE_URL } from '../core/map';
import { Punto, Ubicacion } from '../core/models';
import { GeocodingService } from '../core/services/geocoding.service';
import { NotificationService } from '../core/services/notification.service';

/**
 * Campo de ubicación (columna POINT): se elige el punto en el mapa y se obtiene una dirección aproximada que
 * se puede corregir. No muestra coordenadas. El punto se puede arrastrar, o fijarse con la ubicación actual
 * o con el centro del mapa (útil con teclado). El valor es `{ punto, direccion }`.
 */
@Component({
  selector: 'app-location-field',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => LocationFieldComponent),
      multi: true,
    },
  ],
  template: `
    <fieldset>
      <legend>{{ label() }}</legend>
      <div #mapHost class="map" role="application" aria-label="Mapa para elegir la ubicación"></div>
      <p class="muted tiny">
        @if (mapFailed()) {
          No se pudo cargar el mapa. Usa tu ubicación actual.
        } @else if (point()) {
          Ubicación seleccionada. Puedes arrastrar el punto para ajustarla.
        } @else {
          Haz clic en el mapa para marcar la ubicación.
        }
      </p>
      <div class="actions">
        <button type="button" class="btn btn-outline" (click)="useMyLocation()">
          📍 Usar mi ubicación actual
        </button>
        <button
          type="button"
          class="btn btn-outline"
          [disabled]="!mapReady()"
          (click)="useMapCenter()"
        >
          🎯 Marcar el centro del mapa
        </button>
      </div>
      @if (point()) {
        <label class="field direccion-campo">
          <span>Dirección aproximada</span>
          <textarea
            rows="4"
            maxlength="255"
            autocomplete="off"
            placeholder="Calle y número, colonia, alcaldía, C.P."
            [value]="direccion()"
            (input)="setDireccion($event)"
          ></textarea>
          <small class="muted" aria-live="polite">
            @if (buscando()) {
              Buscando dirección…
            } @else if (estadoDireccion() === 'sin-datos') {
              No se encontró una dirección para este punto; puedes escribirla.
            } @else if (estadoDireccion() === 'error') {
              No se pudo obtener la dirección; puedes escribirla.
            } @else {
              Una parte por línea. Puedes corregirla si hace falta, por ejemplo para agregar el
              número.
            }
          </small>
        </label>
      }
    </fieldset>
  `,
  styles: `
    fieldset {
      border: 0;
      padding: 0;
      margin: 0 0 16px;
      min-width: 0;
    }
    legend {
      padding: 0;
      margin-bottom: 7px;
      font-size: 14px;
      font-weight: 600;
    }
    .map {
      position: relative;
      z-index: 0;
      height: 260px;
      border: 1px solid var(--border);
      border-radius: 10px;
      overflow: hidden;
    }
    .tiny {
      font-size: 12px;
      margin: 6px 0 12px;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
    }
    .direccion-campo {
      margin: 14px 0 0;
    }
    small {
      display: block;
      margin-top: 6px;
      font-size: 12px;
    }
  `,
})
export class LocationFieldComponent implements ControlValueAccessor {
  readonly label = input.required<string>();
  /** Color del punto: rojo para el último lugar visto, azul para un avistamiento. */
  readonly color = input<'rojo' | 'azul'>('rojo');

  protected readonly point = signal<Punto | null>(null);
  protected readonly direccion = signal('');
  protected readonly buscando = signal(false);
  protected readonly estadoDireccion = signal<'ok' | 'sin-datos' | 'error'>('ok');
  protected readonly mapFailed = signal(false);
  protected readonly mapReady = signal(false);

  private readonly mapHost = viewChild.required<ElementRef<HTMLElement>>('mapHost');
  private readonly notifications = inject(NotificationService);
  private readonly geocoding = inject(GeocodingService);
  private leaflet?: typeof Leaflet;
  private map?: Leaflet.Map;
  private marker?: Leaflet.Marker;
  private busqueda?: AbortController;
  /** true si la persona escribió la dirección: una respuesta tardía del servicio ya no la sobrescribe. */
  private editada = false;
  private onChange: (value: Ubicacion | null) => void = () => {};

  constructor() {
    let destroyed = false;
    inject(DestroyRef).onDestroy(() => {
      destroyed = true;
      this.busqueda?.abort();
      this.map?.remove();
    });
    afterNextRender(() => this.initMap(() => destroyed));
    // Mantiene el marcador sincronizado con el valor del formulario (writeValue / reset).
    effect(() => {
      this.mapReady();
      this.syncMarker(this.point());
    });
  }

  writeValue(value: Ubicacion | null): void {
    this.busqueda?.abort();
    this.buscando.set(false);
    this.estadoDireccion.set('ok');
    this.editada = false;
    this.point.set(value?.punto ?? null);
    this.direccion.set(direccionEnLineas(value?.direccion));
  }
  registerOnChange(fn: (value: Ubicacion | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(): void {}

  protected setDireccion(event: Event): void {
    this.busqueda?.abort(); // si la persona escribe, ya no se espera la respuesta del servicio
    this.buscando.set(false);
    this.editada = true;
    this.direccion.set((event.target as HTMLTextAreaElement).value);
    this.emitir();
  }

  protected useMyLocation(): void {
    if (!navigator.geolocation) {
      this.notifications.error('Tu navegador no permite obtener la ubicación.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => this.pick(coords.latitude, coords.longitude),
      () =>
        this.notifications.error(
          'No fue posible obtener tu ubicación. Revisa los permisos del navegador.',
        ),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  protected useMapCenter(): void {
    const center = this.map?.getCenter();
    if (center) this.pick(center.lat, center.lng);
  }

  private emitir(): void {
    const punto = this.point();
    this.onChange(
      punto ? { punto, direccion: direccionEnUnaLinea(this.direccion()) || null } : null,
    );
  }

  /** Fija el punto elegido (desde el mapa, el marcador, la ubicación actual o el centro del mapa) y busca su dirección. */
  private pick(lat: number, lng: number): void {
    const punto = { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
    this.placeMarker(punto);
    this.point.set(punto);
    this.editada = false;
    this.direccion.set('');
    this.emitir();
    this.buscarDireccion(punto);
  }

  private buscarDireccion(punto: Punto): void {
    this.busqueda?.abort();
    const busqueda = new AbortController();
    this.busqueda = busqueda;
    this.buscando.set(true);
    this.estadoDireccion.set('ok');
    this.geocoding.direccionDe(punto, busqueda.signal).then(
      (direccion) => {
        if (busqueda.signal.aborted) return; // el punto cambió o la persona escribió su propia dirección
        this.buscando.set(false);
        if (direccion === null) {
          this.estadoDireccion.set('sin-datos');
          return;
        }
        this.direccion.set(direccionEnLineas(direccion));
        this.emitir();
      },
      () => {
        if (busqueda.signal.aborted) return;
        this.buscando.set(false);
        this.estadoDireccion.set('error');
      },
    );
  }

  private async initMap(isDestroyed: () => boolean): Promise<void> {
    try {
      const L = await import('leaflet');
      if (isDestroyed()) return;
      const start = this.point();
      const map = L.map(this.mapHost().nativeElement, { scrollWheelZoom: false }).setView(
        start ?? CDMX,
        start ? 16 : 11,
      );
      L.tileLayer(TILE_URL, { maxZoom: 19, attribution: MAP_ATTRIBUTION_HTML }).addTo(map);
      map.attributionControl.setPrefix(false);
      map.on('click', (e: Leaflet.LeafletMouseEvent) => this.pick(e.latlng.lat, e.latlng.lng));
      this.leaflet = L;
      this.map = map;
      this.mapReady.set(true);
    } catch {
      this.mapFailed.set(true);
    }
  }

  private syncMarker(p: Punto | null): void {
    if (!this.map) return;
    if (!p) {
      this.marker?.remove();
      this.marker = undefined;
      return;
    }
    const current = this.marker?.getLatLng();
    if (current && current.lat === p.lat && current.lng === p.lng) return;
    this.placeMarker(p);
    this.map.setView(p, Math.max(this.map.getZoom(), 15));
  }

  private placeMarker(p: Punto): void {
    const L = this.leaflet;
    if (!L || !this.map) return;
    if (this.marker) {
      this.marker.setLatLng(p);
      return;
    }
    const icon = L.divIcon({
      className: `rupe-dot rupe-dot-${this.color()}`,
      html: '',
      iconSize: [22, 22],
      iconAnchor: [11, 11],
    });
    this.marker = L.marker(p, { icon, draggable: true, alt: 'Ubicación seleccionada' }).addTo(
      this.map,
    );
    this.marker.on('dragend', () => {
      const ll = this.marker!.getLatLng();
      this.pick(ll.lat, ll.lng);
    });
  }
}
