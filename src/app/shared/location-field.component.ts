import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  forwardRef,
  inject,
  input,
  signal,
  viewChild,
} from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import type * as Leaflet from 'leaflet';
import { CDMX, MAP_ATTRIBUTION_HTML, TILE_URL } from '../core/map';
import { Punto } from '../core/models';
import { NotificationService } from '../core/services/notification.service';
import { esPuntoValido, mapUrl } from '../core/utils';

/**
 * Campo de ubicación (columna POINT). Se elige haciendo clic en el mapa (el marcador se puede arrastrar),
 * escribiendo las coordenadas o con la ubicación actual del dispositivo.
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
          No se pudo cargar el mapa. Escribe las coordenadas o usa tu ubicación actual.
        } @else {
          Haz clic en el mapa para colocar el marcador; puedes arrastrarlo para ajustarlo.
        }
      </p>
      <div class="coords">
        <label class="field">
          <span>Latitud</span>
          <input
            type="text"
            inputmode="decimal"
            autocomplete="off"
            placeholder="19.43260"
            [value]="lat()"
            (input)="setLat($event)"
          />
        </label>
        <label class="field">
          <span>Longitud</span>
          <input
            type="text"
            inputmode="decimal"
            autocomplete="off"
            placeholder="-99.13320"
            [value]="lng()"
            (input)="setLng($event)"
          />
        </label>
      </div>
      <div class="actions">
        <button type="button" class="btn btn-outline" (click)="useMyLocation()">
          📍 Usar mi ubicación actual
        </button>
        @if (point(); as p) {
          <a [href]="url(p)" target="_blank" rel="noopener">Ver en OpenStreetMap ↗</a>
        }
      </div>
      @if (invalid()) {
        <p class="hint-error" role="alert">
          Ingresa una latitud entre -90 y 90 y una longitud entre -180 y 180.
        </p>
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
    .coords {
      display: flex;
      gap: 12px;
    }
    .coords .field {
      flex: 1;
      margin-bottom: 8px;
    }
    .actions {
      display: flex;
      flex-wrap: wrap;
      align-items: center;
      gap: 14px;
      font-size: 14px;
    }
    a {
      color: var(--link);
    }
  `,
})
export class LocationFieldComponent implements ControlValueAccessor {
  readonly label = input.required<string>();

  protected readonly lat = signal('');
  protected readonly lng = signal('');
  protected readonly point = computed<Punto | null>(() => {
    const p = { lat: this.parse(this.lat()), lng: this.parse(this.lng()) };
    return esPuntoValido(p) ? p : null;
  });
  protected readonly invalid = computed(
    () => (this.lat() !== '' || this.lng() !== '') && !this.point(),
  );
  protected readonly mapFailed = signal(false);
  protected readonly url = mapUrl;

  private readonly mapHost = viewChild.required<ElementRef<HTMLElement>>('mapHost');
  private readonly notifications = inject(NotificationService);
  private readonly mapReady = signal(false);
  private leaflet?: typeof Leaflet;
  private map?: Leaflet.Map;
  private marker?: Leaflet.Marker;
  private onChange: (value: Punto | null) => void = () => {};

  constructor() {
    let destroyed = false;
    inject(DestroyRef).onDestroy(() => {
      destroyed = true;
      this.map?.remove();
    });
    afterNextRender(() => this.initMap(() => destroyed));
    // Mantiene el marcador sincronizado con lo escrito en los campos (y con writeValue / reset).
    effect(() => {
      this.mapReady();
      this.syncMarker(this.point());
    });
  }

  writeValue(value: Punto | null): void {
    this.lat.set(value ? String(value.lat) : '');
    this.lng.set(value ? String(value.lng) : '');
  }
  registerOnChange(fn: (value: Punto | null) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(): void {}

  protected setLat(event: Event): void {
    this.lat.set((event.target as HTMLInputElement).value);
    this.onChange(this.point());
  }

  protected setLng(event: Event): void {
    this.lng.set((event.target as HTMLInputElement).value);
    this.onChange(this.point());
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

  /** Fija el punto elegido (desde el mapa, el marcador o la ubicación actual). */
  private pick(lat: number, lng: number): void {
    const rounded = { lat: Number(lat.toFixed(6)), lng: Number(lng.toFixed(6)) };
    this.placeMarker(rounded);
    this.lat.set(String(rounded.lat));
    this.lng.set(String(rounded.lng));
    this.onChange(this.point());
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
      className: 'rupe-pin',
      html: '<span></span>',
      iconSize: [30, 36],
      iconAnchor: [15, 36],
    });
    this.marker = L.marker(p, { icon, draggable: true, alt: 'Ubicación seleccionada' }).addTo(
      this.map,
    );
    this.marker.on('dragend', () => {
      const ll = this.marker!.getLatLng();
      this.pick(ll.lat, ll.lng);
    });
  }

  /** Acepta coma decimal; vacío o texto inválido → NaN. */
  private parse(text: string): number {
    return text.trim() === '' ? NaN : Number(text.trim().replace(',', '.'));
  }
}
