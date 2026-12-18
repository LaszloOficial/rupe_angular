import {
  Component,
  DestroyRef,
  ElementRef,
  afterNextRender,
  computed,
  effect,
  inject,
  input,
  signal,
} from '@angular/core';
import { marcadoresDe } from '../core/map';
import { Reporte } from '../core/models';
import { StaticMapResult, StaticMapService } from '../core/services/static-map.service';

/**
 * Minimapa de un reporte: punto rojo en el último lugar visto y puntos azules en los avistamientos.
 * No muestra coordenadas. Solo carga teselas cuando está a la vista.
 */
@Component({
  selector: 'app-mini-map',
  template: `
    <div
      class="mini"
      [style.width.px]="width()"
      [style.aspect-ratio]="width() + ' / ' + height()"
      role="img"
      [attr.aria-label]="descripcion()"
    >
      @if (result(); as r) {
        <img [src]="r.url" alt="" />
        @for (d of r.dots; track $index) {
          <span
            [class]="'dot dot-' + d.tipo"
            [style.left.%]="(d.x / width()) * 100"
            [style.top.%]="(d.y / height()) * 100"
            aria-hidden="true"
          ></span>
        }
      } @else if (failed()) {
        <span class="note">Mapa no disponible</span>
      } @else {
        <span class="note">Cargando mapa…</span>
      }
    </div>
  `,
  styles: `
    .mini {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      max-width: 100%;
      overflow: hidden;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--surface-2);
    }
    img {
      display: block;
      width: 100%;
      height: 100%;
      filter: invert(1) hue-rotate(180deg) brightness(0.92) contrast(0.9);
    }
    .dot {
      position: absolute;
      box-sizing: border-box;
      border: 2px solid #fff;
      border-radius: 50%;
      box-shadow: 0 1px 4px rgba(0, 0, 0, 0.6);
      transform: translate(-50%, -50%);
      pointer-events: none;
    }
    .dot-ultimo {
      width: 16px;
      height: 16px;
      background: #e5252a;
    }
    .dot-avistamiento {
      width: 14px;
      height: 14px;
      background: #2f7df6;
    }
    .note {
      padding: 6px;
      text-align: center;
      font-size: 11px;
      line-height: 1.4;
      color: var(--muted);
    }
  `,
})
export class MiniMapComponent {
  readonly reporte = input.required<Reporte>();
  readonly width = input(160);
  readonly height = input(110);
  readonly maxZoom = input(15);

  private readonly maps = inject(StaticMapService);
  protected readonly result = signal<StaticMapResult | null>(null);
  protected readonly failed = signal(false);
  protected readonly descripcion = computed(() => {
    const n = this.reporte().avistamientos.length;
    return (
      'Mapa con el último lugar visto' +
      (n ? ` y ${n} ${n === 1 ? 'avistamiento' : 'avistamientos'}` : '')
    );
  });
  private readonly visible = signal(typeof IntersectionObserver === 'undefined');

  constructor() {
    const host: HTMLElement = inject(ElementRef).nativeElement;
    const destroyRef = inject(DestroyRef);
    afterNextRender(() => {
      if (this.visible()) return;
      const observer = new IntersectionObserver(([entry]) => {
        if (entry.isIntersecting) {
          this.visible.set(true);
          observer.disconnect();
        }
      });
      observer.observe(host);
      destroyRef.onDestroy(() => observer.disconnect());
    });

    effect((onCleanup) => {
      if (!this.visible()) return;
      const marcadores = marcadoresDe(this.reporte());
      const options = {
        width: this.width(),
        height: this.height(),
        maxZoom: this.maxZoom(),
        dots: false,
      };
      let cancelled = false;
      onCleanup(() => (cancelled = true));
      this.result.set(null);
      this.failed.set(false);
      this.maps
        .render(marcadores, options)
        .then((r) => !cancelled && this.result.set(r))
        .catch(() => !cancelled && this.failed.set(true));
    });
  }
}
