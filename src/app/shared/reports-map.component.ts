import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  effect,
  inject,
  input,
  output,
  signal,
  untracked,
  viewChild,
} from '@angular/core';
import type * as Leaflet from 'leaflet';
import { CDMX, MAP_ATTRIBUTION_HTML, TILE_URL, textoComoElemento } from '../core/map';
import { Punto } from '../core/models';

export interface PuntoReporte {
  id: number;
  punto: Punto;
  /** Texto corto al pasar el cursor, p. ej. «RU-001 · Max». */
  etiqueta: string;
}

/**
 * Mapa con un punto rojo por reporte (su último lugar visto). Al hacer clic en un punto se emite el id del reporte;
 * el punto del reporte `seleccionado` se resalta. No muestra coordenadas.
 */
@Component({
  selector: 'app-reports-map',
  template: `
    <div
      #mapHost
      class="map"
      role="application"
      aria-label="Mapa de reportes activos: cada punto rojo es el último lugar donde se vio a una mascota"
    ></div>
    <p class="muted tiny leyenda">
      @if (mapFailed()) {
        No se pudo cargar el mapa.
      } @else if (!puntos().length) {
        No hay reportes activos que mostrar en el mapa.
      } @else {
        <span class="punto" aria-hidden="true"></span>
        {{ puntos().length === 1 ? '1 reporte activo' : puntos().length + ' reportes activos' }}.
        Haz clic en un punto para ver el reporte.
      }
    </p>
  `,
  styles: `
    .map {
      position: relative;
      z-index: 0;
      height: 360px;
      border: 1px solid var(--border);
      border-radius: 12px;
      overflow: hidden;
    }
    .leyenda {
      margin: 8px 0 0;
    }
    .punto {
      display: inline-block;
      width: 10px;
      height: 10px;
      margin-right: 6px;
      vertical-align: middle;
      border: 2px solid #fff;
      border-radius: 50%;
      background: #e5252a;
      box-sizing: content-box;
    }
  `,
})
export class ReportsMapComponent {
  readonly puntos = input.required<PuntoReporte[]>();
  /** Id del reporte que se muestra al frente en el carrusel. */
  readonly seleccionado = input<number | null>(null);
  readonly elegido = output<number>();

  protected readonly mapFailed = signal(false);
  private readonly mapReady = signal(false);
  private readonly mapHost = viewChild.required<ElementRef<HTMLElement>>('mapHost');
  private leaflet?: typeof Leaflet;
  private map?: Leaflet.Map;
  private capa?: Leaflet.LayerGroup;
  private readonly marcadores = new Map<number, Leaflet.Marker>();

  constructor() {
    let destroyed = false;
    inject(DestroyRef).onDestroy(() => {
      destroyed = true;
      this.map?.remove();
    });
    afterNextRender(() => this.initMap(() => destroyed));
    effect(() => {
      this.mapReady();
      this.dibujar(this.puntos());
    });
    effect(() => {
      this.mapReady();
      this.puntos(); // si se vuelven a dibujar los puntos, se vuelve a resaltar el elegido
      this.resaltar(this.seleccionado());
    });
  }

  private async initMap(isDestroyed: () => boolean): Promise<void> {
    try {
      const L = await import('leaflet');
      if (isDestroyed()) return;
      // En el celular, arrastrar el mapa con un dedo impediría desplazar la página: ahí solo se acerca con pellizco.
      const map = L.map(this.mapHost().nativeElement, {
        scrollWheelZoom: false,
        dragging: !L.Browser.mobile,
      }).setView(CDMX, 11);
      L.tileLayer(TILE_URL, { maxZoom: 19, attribution: MAP_ATTRIBUTION_HTML }).addTo(map);
      map.attributionControl.setPrefix(false);
      this.capa = L.layerGroup().addTo(map);
      this.leaflet = L;
      this.map = map;
      this.mapReady.set(true);
    } catch {
      this.mapFailed.set(true);
    }
  }

  private dibujar(puntos: PuntoReporte[]): void {
    const L = this.leaflet;
    const map = this.map;
    const capa = this.capa;
    if (!L || !map || !capa) return;

    capa.clearLayers();
    this.marcadores.clear();
    for (const p of puntos) {
      const icon = L.divIcon({
        className: 'rupe-punto-reporte',
        html: '<span></span>',
        iconSize: [26, 26],
        iconAnchor: [13, 13],
      });
      const marcador = L.marker(p.punto, { icon })
        .bindTooltip(textoComoElemento(p.etiqueta), {
          direction: 'top',
          offset: [0, -12],
          className: 'rupe-etiqueta',
        })
        .on('click', () => this.elegido.emit(p.id))
        .addTo(capa);
      marcador.getElement()?.setAttribute('aria-label', `Ver el reporte ${p.etiqueta}`);
      this.marcadores.set(p.id, marcador);
    }
    this.encuadrar(puntos);
    this.resaltar(untracked(() => this.seleccionado()));
  }

  /** Deja a la vista todos los puntos (si el mapa no tiene tamaño todavía, solo lo centra en el primero). */
  private encuadrar(puntos: PuntoReporte[]): void {
    const L = this.leaflet;
    const map = this.map;
    if (!L || !map) return;
    if (!puntos.length) {
      map.setView(CDMX, 11);
      return;
    }
    const tamano = map.getSize();
    if (puntos.length === 1 || tamano.x === 0 || tamano.y === 0) {
      map.setView(puntos[0].punto, puntos.length === 1 ? 14 : 12);
      return;
    }
    map.fitBounds(
      L.latLngBounds(puntos.map((p) => [p.punto.lat, p.punto.lng] as [number, number])),
      {
        padding: [40, 40],
        maxZoom: 15,
      },
    );
  }

  private resaltar(id: number | null): void {
    const map = this.map;
    if (!map) return;
    for (const [reporteId, marcador] of this.marcadores) {
      const activo = reporteId === id;
      marcador.getElement()?.classList.toggle('seleccionado', activo);
      marcador.setZIndexOffset(activo ? 1000 : 0);
    }
    const marcador = id === null ? undefined : this.marcadores.get(id);
    const tamano = map.getSize();
    if (
      marcador &&
      tamano.x > 0 &&
      tamano.y > 0 &&
      !map.getBounds().contains(marcador.getLatLng())
    ) {
      map.panTo(marcador.getLatLng()); // si el reporte elegido queda fuera de la vista, se lleva el mapa hasta él
    }
  }
}
