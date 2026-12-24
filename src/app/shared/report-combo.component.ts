import { Component, ElementRef, computed, forwardRef, inject, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { EstadoReporte } from '../core/models';
import { normalizar } from '../core/utils';

export interface OpcionReporte {
  folio: string;
  mascota: string;
  estado: EstadoReporte;
  activo: boolean;
}

/** Sin mayúsculas, acentos ni guiones: «RU001» encuentra «RU-001». */
const plano = (s: string) => normalizar(s).replace(/-/g, '');
let contador = 0;

/**
 * Combo de reportes con autocompletado (patrón ARIA «combobox»): se puede escribir el folio, el nombre de la mascota
 * o el estado y la lista muestra solo lo que coincide. Los activos se ven en verde y los inactivos en rojo grisáceo
 * (se pueden elegir, pero no admiten avistamientos). El valor del formulario es el folio, o '' si no hay selección.
 */
@Component({
  selector: 'app-report-combo',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ReportComboComponent),
      multi: true,
    },
  ],
  host: { '(document:click)': 'alHacerClicEnDocumento($event)' },
  templateUrl: './report-combo.component.html',
  styleUrl: './report-combo.component.css',
})
export class ReportComboComponent implements ControlValueAccessor {
  readonly opciones = input.required<OpcionReporte[]>();
  readonly placeholder = input('Selecciona un reporte');

  protected readonly id = `combo-reporte-${contador++}`;
  /** Folio elegido ('' = ninguno). */
  protected readonly valor = signal('');
  /** Lo que la persona está escribiendo; null cuando el cuadro muestra la selección. */
  protected readonly escrito = signal<string | null>(null);
  protected readonly abierto = signal(false);
  protected readonly indice = signal(0);
  protected readonly deshabilitado = signal(false);

  private readonly host: HTMLElement = inject(ElementRef).nativeElement;
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  protected readonly seleccion = computed(() =>
    this.opciones().find((o) => o.folio === this.valor()),
  );
  protected readonly texto = computed(() => this.escrito() ?? this.etiqueta(this.seleccion()));
  protected readonly visibles = computed(() => {
    const terminos = plano(this.escrito() ?? '')
      .split(/\s+/)
      .filter(Boolean);
    return this.opciones().filter((o) => {
      const pajar = plano(`${o.folio} ${o.mascota} ${o.estado}`);
      return terminos.every((t) => pajar.includes(t));
    });
  });
  protected readonly grupos = computed(() =>
    [
      { titulo: 'Reportes activos', opciones: this.visibles().filter((o) => o.activo) },
      {
        titulo: 'Reportes inactivos (no admiten avistamientos)',
        opciones: this.visibles().filter((o) => !o.activo),
      },
    ].filter((g) => g.opciones.length),
  );
  /** Opciones visibles en el orden en que se ven (para moverse con el teclado). */
  protected readonly lista = computed(() => this.grupos().flatMap((g) => g.opciones));
  protected readonly opcionResaltada = computed(() =>
    this.abierto() ? this.lista()[this.indice()] : undefined,
  );

  writeValue(value: string | null): void {
    this.valor.set(value ?? '');
    this.escrito.set(null);
  }
  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }
  setDisabledState(disabled: boolean): void {
    this.deshabilitado.set(disabled);
  }

  protected etiqueta(o: OpcionReporte | undefined): string {
    if (!o) return '';
    return `${o.folio} · ${o.mascota}` + (o.activo ? '' : ` — ${o.estado}`);
  }
  protected opcionId(o: OpcionReporte): string {
    return `${this.id}-${o.folio}`;
  }

  protected abrir(): void {
    if (this.abierto() || this.deshabilitado()) return;
    this.indice.set(
      Math.max(
        0,
        this.lista().findIndex((o) => o.folio === this.valor()),
      ),
    );
    this.abierto.set(true);
  }

  protected alternar(): void {
    if (this.abierto()) {
      this.cerrar();
    } else {
      this.host.querySelector('input')?.focus();
      this.abrir();
    }
  }

  protected escribir(event: Event): void {
    this.escrito.set((event.target as HTMLInputElement).value);
    this.indice.set(0);
    this.abierto.set(true);
    if (this.valor() !== '') {
      // Al editar el texto, la selección anterior deja de valer hasta que se elija otra opción.
      this.valor.set('');
      this.onChange('');
    }
  }

  protected elegir(o: OpcionReporte): void {
    this.valor.set(o.folio);
    this.escrito.set(null);
    this.abierto.set(false);
    this.onChange(o.folio);
    this.onTouched();
  }

  /** El cursor sobre una opción la resalta igual que las flechas del teclado (un solo resaltado a la vez). */
  protected resaltar(o: OpcionReporte): void {
    const i = this.lista().indexOf(o);
    if (i >= 0 && i !== this.indice()) this.indice.set(i);
  }

  protected cerrar(): void {
    this.abierto.set(false);
    this.escrito.set(null); // el cuadro vuelve a mostrar la selección (o queda vacío)
  }

  protected alSalir(): void {
    // Si escribió un folio completo y no lo eligió de la lista, se acepta.
    const escrito = this.escrito();
    if (escrito && !this.valor()) {
      const exacta = this.opciones().find((o) => plano(o.folio) === plano(escrito));
      if (exacta) {
        this.elegir(exacta);
        return;
      }
    }
    this.cerrar();
    this.onTouched();
  }

  protected alHacerClicEnDocumento(event: Event): void {
    if (this.abierto() && !this.host.contains(event.target as Node)) this.cerrar();
  }

  protected teclas(event: KeyboardEvent): void {
    switch (event.key) {
      case 'ArrowDown':
      case 'ArrowUp': {
        event.preventDefault();
        if (!this.abierto()) {
          this.abrir();
          break;
        }
        const n = this.lista().length;
        if (n) this.indice.set((this.indice() + (event.key === 'ArrowDown' ? 1 : -1) + n) % n);
        setTimeout(() =>
          this.host.querySelector('.resaltada')?.scrollIntoView?.({ block: 'nearest' }),
        );
        break;
      }
      case 'Enter': {
        event.preventDefault(); // un combo nunca envía el formulario
        const o = this.opcionResaltada();
        if (o) this.elegir(o);
        break;
      }
      case 'Escape':
        if (this.abierto()) {
          event.preventDefault();
          this.cerrar();
        }
        break;
    }
  }
}
