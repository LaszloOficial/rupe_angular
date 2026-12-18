import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { CDMX } from '../core/map';
import { Punto } from '../core/models';
import { LocationFieldComponent } from './location-field.component';

@Component({
  imports: [ReactiveFormsModule, LocationFieldComponent],
  template: `<app-location-field label="Lugar" [color]="color" [formControl]="control" />`,
})
class HostComponent {
  color: 'rojo' | 'azul' = 'rojo';
  readonly control = new FormControl<Punto | null>(null);
}

describe('LocationFieldComponent (mapa interactivo)', () => {
  async function render(color: 'rojo' | 'azul' = 'rojo') {
    const fixture = TestBed.createComponent(HostComponent);
    fixture.componentInstance.color = color;
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => expect(el.querySelector('.leaflet-container')).not.toBeNull());
    return { fixture, el, control: fixture.componentInstance.control };
  }
  const clickMap = (el: HTMLElement) =>
    el
      .querySelector('.leaflet-container')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true, clientX: 0, clientY: 0 }));

  it('no muestra campos de latitud ni longitud: la ubicación se elige solo en el mapa', async () => {
    const { el } = await render();
    expect(el.querySelectorAll('input')).toHaveLength(0);
    expect(el.textContent).not.toMatch(/latitud|longitud/i);
  });

  it('al hacer clic en el mapa coloca el punto y actualiza el formulario', async () => {
    const { fixture, el, control } = await render();
    expect(el.querySelector('.rupe-dot')).toBeNull();

    clickMap(el);
    await fixture.whenStable();

    expect(control.value).toMatchObject({ lat: expect.any(Number), lng: expect.any(Number) });
    expect(el.querySelector('.rupe-dot')).not.toBeNull();
    expect(el.textContent).toContain('Ubicación seleccionada');
    expect(el.textContent).not.toMatch(/\d{2}\.\d{4,}/); // sin coordenadas visibles
  });

  it('el punto es rojo para el último lugar visto y azul para un avistamiento', async () => {
    const rojo = await render('rojo');
    clickMap(rojo.el);
    await rojo.fixture.whenStable();
    expect(rojo.el.querySelector('.rupe-dot')?.classList.contains('rupe-dot-rojo')).toBe(true);

    const azul = await render('azul');
    clickMap(azul.el);
    await azul.fixture.whenStable();
    expect(azul.el.querySelector('.rupe-dot')?.classList.contains('rupe-dot-azul')).toBe(true);
  });

  it('«Marcar el centro del mapa» fija el punto sin usar el ratón', async () => {
    const { fixture, el, control } = await render();
    const boton = Array.from(el.querySelectorAll('button')).find((b) =>
      b.textContent?.includes('centro'),
    )!;
    boton.click();
    await fixture.whenStable();
    expect(control.value?.lat).toBeCloseTo(CDMX.lat, 4);
    expect(control.value?.lng).toBeCloseTo(CDMX.lng, 4);
    expect(el.querySelector('.rupe-dot')).not.toBeNull();
  });

  it('un valor del formulario coloca el punto y reset lo quita', async () => {
    const { fixture, el, control } = await render();
    control.setValue({ lat: 19.5, lng: -99.2 });
    await fixture.whenStable();
    expect(el.querySelectorAll('.rupe-dot')).toHaveLength(1);

    control.reset();
    await fixture.whenStable();
    expect(el.querySelector('.rupe-dot')).toBeNull();
    expect(el.textContent).toContain('Haz clic en el mapa');
  });
});
