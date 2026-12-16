import { Component, computed, forwardRef, inject, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Punto } from '../core/models';
import { NotificationService } from '../core/services/notification.service';
import { esPuntoValido, mapUrl } from '../core/utils';

/** Campo de ubicación (columna POINT): latitud y longitud, o la ubicación actual del dispositivo. */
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
          <a [href]="url(p)" target="_blank" rel="noopener">Ver en el mapa ↗</a>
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
  protected readonly url = mapUrl;

  private readonly notifications = inject(NotificationService);
  private onChange: (value: Punto | null) => void = () => {};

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
      ({ coords }) => {
        this.lat.set(coords.latitude.toFixed(6));
        this.lng.set(coords.longitude.toFixed(6));
        this.onChange(this.point());
      },
      () =>
        this.notifications.error(
          'No fue posible obtener tu ubicación. Revisa los permisos del navegador.',
        ),
      { enableHighAccuracy: true, timeout: 10000 },
    );
  }

  /** Acepta coma decimal; vacío o texto inválido → NaN. */
  private parse(text: string): number {
    return text.trim() === '' ? NaN : Number(text.trim().replace(',', '.'));
  }
}
