import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { Punto } from '../core/models';
import { LocationFieldComponent } from './location-field.component';

@Component({
  imports: [ReactiveFormsModule, LocationFieldComponent],
  template: `<app-location-field label="Lugar" [formControl]="control" />`,
})
class HostComponent {
  readonly control = new FormControl<Punto | null>(null);
}

describe('LocationFieldComponent (mapa interactivo)', () => {
  async function render() {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    await vi.waitFor(() => expect(el.querySelector('.leaflet-container')).not.toBeNull());
    return { fixture, el, control: fixture.componentInstance.control };
  }
  const inputs = (el: HTMLElement) => Array.from(el.querySelectorAll<HTMLInputElement>('input'));

  it('al hacer clic en el mapa coloca el marcador y actualiza el formulario y las coordenadas', async () => {
    const { fixture, el, control } = await render();
    expect(el.querySelector('.rupe-pin')).toBeNull();

    el.querySelector('.leaflet-container')!.dispatchEvent(
      new MouseEvent('click', { bubbles: true, clientX: 0, clientY: 0 }),
    );
    await fixture.whenStable();

    expect(control.value).toMatchObject({ lat: expect.any(Number), lng: expect.any(Number) });
    expect(el.querySelector('.rupe-pin')).not.toBeNull();
    expect(inputs(el)[0].value).toBe(String(control.value!.lat));
    expect(inputs(el)[1].value).toBe(String(control.value!.lng));
  });

  it('un valor del formulario (o escribir coordenadas) mueve el marcador; reset lo quita', async () => {
    const { fixture, el, control } = await render();

    control.setValue({ lat: 19.5, lng: -99.2 });
    await fixture.whenStable();
    expect(inputs(el)[0].value).toBe('19.5');
    expect(el.querySelectorAll('.rupe-pin')).toHaveLength(1);

    const lat = inputs(el)[0];
    lat.value = '19,6'; // coma decimal
    lat.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(control.value).toEqual({ lat: 19.6, lng: -99.2 });

    control.reset();
    await fixture.whenStable();
    expect(el.querySelector('.rupe-pin')).toBeNull();
    expect(inputs(el)[0].value).toBe('');
  });

  it('coordenadas fuera de rango dejan el valor en null y avisan', async () => {
    const { fixture, el, control } = await render();
    control.setValue({ lat: 19.5, lng: -99.2 });
    const lat = inputs(el)[0];
    lat.value = '95';
    lat.dispatchEvent(new Event('input'));
    await fixture.whenStable();
    expect(control.value).toBeNull();
    expect(el.querySelector('.hint-error')?.textContent).toContain('latitud entre -90 y 90');
  });
});
