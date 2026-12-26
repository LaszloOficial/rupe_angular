import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { PuntoReporte, ReportsMapComponent } from './reports-map.component';

const PUNTOS: PuntoReporte[] = [
  { id: 1, punto: { lat: 19.3467, lng: -99.1618 }, etiqueta: 'RU-001 · Max' },
  { id: 2, punto: { lat: 19.3727, lng: -99.1587 }, etiqueta: 'RU-002 · Luna' },
];

@Component({
  imports: [ReportsMapComponent],
  template: `<app-reports-map
    [puntos]="puntos()"
    [seleccionado]="seleccionado()"
    (elegido)="elegidos.push($event)"
  />`,
})
class HostComponent {
  readonly puntos = signal<PuntoReporte[]>(PUNTOS);
  readonly seleccionado = signal<number | null>(null);
  readonly elegidos: number[] = [];
}

describe('ReportsMapComponent (puntos rojos de los reportes activos)', () => {
  async function render() {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.querySelectorAll('.rupe-punto-reporte')).toHaveLength(2);
    });
    return { fixture, el, host: fixture.componentInstance };
  }
  const puntos = (el: HTMLElement) =>
    Array.from(el.querySelectorAll<HTMLElement>('.rupe-punto-reporte'));
  const clic = (e: HTMLElement) => e.dispatchEvent(new MouseEvent('click', { bubbles: true }));
  /** Deja que se apliquen los cambios de entradas y los efectos. */
  async function asentar(fixture: { whenStable(): Promise<unknown>; detectChanges(): void }) {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('muestra un punto rojo por reporte, con etiqueta accesible, y no muestra coordenadas', async () => {
    const { el } = await render();
    expect(puntos(el).map((p) => p.getAttribute('aria-label'))).toEqual([
      'Ver el reporte RU-001 · Max',
      'Ver el reporte RU-002 · Luna',
    ]);
    expect(el.querySelector('.leyenda')?.textContent).toContain('2 reportes activos');
    expect(el.textContent).not.toMatch(/\d{2}\.\d{4,}/);
  });

  it('un clic en un punto emite el id de su reporte', async () => {
    const { el, host } = await render();
    clic(puntos(el)[1]);
    clic(puntos(el)[0]);
    expect(host.elegidos).toEqual([2, 1]);
  });

  it('resalta el punto del reporte seleccionado y lo cambia cuando cambia la selección', async () => {
    const { fixture, el, host } = await render();
    expect(el.querySelector('.rupe-punto-reporte.seleccionado')).toBeNull();

    host.seleccionado.set(1);
    await asentar(fixture);
    expect(puntos(el).map((p) => p.classList.contains('seleccionado'))).toEqual([true, false]);

    host.seleccionado.set(2);
    await asentar(fixture);
    expect(puntos(el).map((p) => p.classList.contains('seleccionado'))).toEqual([false, true]);
  });

  it('se actualiza cuando cambia la lista de reportes y avisa si no hay ninguno', async () => {
    const { fixture, el, host } = await render();

    host.puntos.set([PUNTOS[1]]);
    await asentar(fixture);
    expect(puntos(el)).toHaveLength(1);
    expect(el.querySelector('.leyenda')?.textContent).toContain('1 reporte activo');

    host.puntos.set([]);
    await asentar(fixture);
    expect(puntos(el)).toHaveLength(0);
    expect(el.querySelector('.leyenda')?.textContent).toContain('No hay reportes activos');
  });
});
