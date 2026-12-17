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
import { Punto } from '../core/models';
import { StaticMapService } from '../core/services/static-map.service';
import { formatPunto, mapUrl } from '../core/utils';

/** Minimapa de un punto. Un clic lo abre en OpenStreetMap. Solo carga teselas cuando está a la vista. */
@Component({
  selector: 'app-mini-map',
  template: `
    <a
      class="mini"
      [href]="url()"
      target="_blank"
      rel="noopener"
      [style.width.px]="width()"
      [style.height.px]="height()"
      [attr.aria-label]="'Ver ' + texto() + ' en el mapa'"
    >
      @if (src()) {
        <img [src]="src()" alt="" [width]="width()" [height]="height()" />
        <span class="rupe-pin" aria-hidden="true"><span></span></span>
      } @else if (failed()) {
        <span class="note">Mapa no disponible<br />{{ texto() }}</span>
      } @else {
        <span class="note">Cargando mapa…</span>
      }
    </a>
  `,
  styles: `
    .mini {
      position: relative;
      display: flex;
      align-items: center;
      justify-content: center;
      overflow: hidden;
      border: 1px solid var(--border);
      border-radius: 8px;
      background: var(--surface-2);
      text-decoration: none;
    }
    img {
      display: block;
      filter: invert(1) hue-rotate(180deg) brightness(0.92) contrast(0.9);
    }
    .rupe-pin {
      position: absolute;
      left: 50%;
      top: 50%;
      width: 30px;
      height: 36px;
      margin: -36px 0 0 -15px;
      pointer-events: none;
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
  readonly punto = input.required<Punto>();
  readonly width = input(160);
  readonly height = input(110);
  readonly zoom = input(15);

  private readonly maps = inject(StaticMapService);
  protected readonly src = signal('');
  protected readonly failed = signal(false);
  protected readonly url = computed(() => mapUrl(this.punto()));
  protected readonly texto = computed(() => formatPunto(this.punto()));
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
      const options = { width: this.width(), height: this.height(), zoom: this.zoom(), pin: false };
      const punto = this.punto();
      let cancelled = false;
      onCleanup(() => (cancelled = true));
      this.src.set('');
      this.failed.set(false);
      this.maps
        .render(punto, options)
        .then((url) => !cancelled && this.src.set(url))
        .catch(() => !cancelled && this.failed.set(true));
    });
  }
}
