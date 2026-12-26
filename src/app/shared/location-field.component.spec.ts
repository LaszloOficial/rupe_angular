import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { CDMX } from '../core/map';
import { Punto, Ubicacion } from '../core/models';
import { GeocodingService } from '../core/services/geocoding.service';
import { LocationFieldComponent } from './location-field.component';

const DIRECCION = 'Av. Universidad 1000, Del Carmen, Coyoacán, C.P. 04100';
const DIRECCION_EN_LINEAS = 'Av. Universidad 1000\nDel Carmen\nCoyoacán\nC.P. 04100';

@Component({
  imports: [ReactiveFormsModule, LocationFieldComponent],
  template: `<app-location-field label="Lugar" [color]="color" [formControl]="control" />`,
})
class HostComponent {
  color: 'rojo' | 'azul' = 'rojo';
  readonly control = new FormControl<Ubicacion | null>(null);
}

@Component({
  imports: [ReactiveFormsModule, LocationFieldComponent],
  template: `<app-location-field
    label="Lugar"
    color="azul"
    [referencia]="referencia()"
    [etiquetaReferencia]="etiqueta()"
    [formControl]="control"
  />`,
})
class HostReferenciaComponent {
  readonly referencia = signal<Punto | null>({ lat: 19.3467, lng: -99.1618 });
  readonly etiqueta = signal('Último lugar visto · 15/11/2026 18:30');
  readonly control = new FormControl<Ubicacion | null>(null);
}

describe('LocationFieldComponent (mapa interactivo y dirección)', () => {
  const geocoder = { direccionDe: vi.fn() };

  beforeEach(() => {
    geocoder.direccionDe.mockReset().mockResolvedValue(DIRECCION);
    TestBed.configureTestingModule({
      providers: [{ provide: GeocodingService, useValue: geocoder }],
    });
  });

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
  const centro = (el: HTMLElement) =>
    Array.from(el.querySelectorAll('button'))
      .find((b) => b.textContent?.includes('centro'))!
      .click();
  const campoDireccion = (el: HTMLElement) =>
    el.querySelector<HTMLTextAreaElement>('.direccion-campo textarea');
  /** Deja que se resuelvan las promesas pendientes y refresca la vista. */
  async function asentar(fixture: { whenStable(): Promise<unknown>; detectChanges(): void }) {
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('no muestra latitud ni longitud: la ubicación se elige solo en el mapa', async () => {
    const { el } = await render();
    expect(el.querySelectorAll('input')).toHaveLength(0);
    expect(el.textContent).not.toMatch(/latitud|longitud/i);
  });

  it('al hacer clic en el mapa coloca el punto, busca la dirección y actualiza el formulario', async () => {
    const { fixture, el, control } = await render();
    expect(el.querySelector('.rupe-dot')).toBeNull();

    clickMap(el);
    await asentar(fixture);

    expect(geocoder.direccionDe).toHaveBeenCalledTimes(1);
    expect(control.value?.punto).toMatchObject({
      lat: expect.any(Number),
      lng: expect.any(Number),
    });
    expect(control.value?.direccion).toBe(DIRECCION);
    expect(el.querySelector('.rupe-dot')).not.toBeNull();
    expect(campoDireccion(el)?.value).toBe(DIRECCION_EN_LINEAS); // una parte por línea
    expect(el.textContent).not.toMatch(/\d{2}\.\d{4,}/); // sin coordenadas visibles
  });

  it('mientras busca avisa «Buscando dirección…» y el formulario ya es válido', async () => {
    let resolver!: (d: string) => void;
    geocoder.direccionDe.mockReturnValue(new Promise<string>((r) => (resolver = r)));
    const { fixture, el, control } = await render();

    clickMap(el);
    await asentar(fixture);
    expect(el.textContent).toContain('Buscando dirección');
    expect(control.value).toMatchObject({ direccion: null }); // se puede guardar sin esperar

    resolver(DIRECCION);
    await asentar(fixture);
    expect(el.textContent).not.toContain('Buscando dirección');
    expect(control.value?.direccion).toBe(DIRECCION);
  });

  it('la dirección se puede corregir a mano y una respuesta tardía ya no la sobrescribe', async () => {
    let resolver!: (d: string) => void;
    geocoder.direccionDe.mockReturnValue(new Promise<string>((r) => (resolver = r)));
    const { fixture, el, control } = await render();
    clickMap(el);
    await asentar(fixture);

    const campo = campoDireccion(el)!;
    campo.value = 'Av. Universidad 1000 piso 2';
    campo.dispatchEvent(new Event('input'));
    resolver('Otra dirección');
    await asentar(fixture);

    expect(control.value?.direccion).toBe('Av. Universidad 1000 piso 2');
    expect(campoDireccion(el)?.value).toBe('Av. Universidad 1000 piso 2');
  });

  it('un punto nuevo descarta la respuesta del anterior', async () => {
    let resolverA!: (d: string) => void;
    geocoder.direccionDe
      .mockReturnValueOnce(new Promise<string>((r) => (resolverA = r)))
      .mockResolvedValueOnce('Dirección del segundo punto');
    const { fixture, el, control } = await render();

    clickMap(el);
    centro(el); // segundo punto
    await asentar(fixture);
    resolverA('Dirección vieja');
    await asentar(fixture);

    expect(control.value?.direccion).toBe('Dirección del segundo punto');
  });

  it('si el servicio falla o no tiene datos lo avisa y se puede escribir la dirección', async () => {
    geocoder.direccionDe.mockRejectedValue(new Error('sin red'));
    const falla = await render();
    clickMap(falla.el);
    await asentar(falla.fixture);
    expect(falla.el.textContent).toContain('No se pudo obtener la dirección');
    expect(falla.control.value?.direccion).toBeNull();

    const campo = campoDireccion(falla.el)!;
    campo.value = 'Mi casa';
    campo.dispatchEvent(new Event('input'));
    expect(falla.control.value?.direccion).toBe('Mi casa');

    geocoder.direccionDe.mockResolvedValue(null);
    const sinDatos = await render();
    clickMap(sinDatos.el);
    await asentar(sinDatos.fixture);
    expect(sinDatos.el.textContent).toContain('No se encontró una dirección');
  });

  it('el punto es rojo para el último lugar visto y azul para un avistamiento', async () => {
    const rojo = await render('rojo');
    clickMap(rojo.el);
    await asentar(rojo.fixture);
    expect(rojo.el.querySelector('.rupe-dot')?.classList.contains('rupe-dot-rojo')).toBe(true);

    const azul = await render('azul');
    clickMap(azul.el);
    await asentar(azul.fixture);
    expect(azul.el.querySelector('.rupe-dot')?.classList.contains('rupe-dot-azul')).toBe(true);
  });

  it('«Marcar el centro del mapa» fija el punto sin usar el ratón', async () => {
    const { fixture, el, control } = await render();
    centro(el);
    await asentar(fixture);
    expect(control.value?.punto.lat).toBeCloseTo(CDMX.lat, 4);
    expect(control.value?.punto.lng).toBeCloseTo(CDMX.lng, 4);
  });

  it('un valor del formulario coloca el punto y muestra su dirección sin volver a buscarla; reset lo quita', async () => {
    const { fixture, el, control } = await render();
    control.setValue({ punto: { lat: 19.5, lng: -99.2 }, direccion: 'Calle Guardada 5, Centro' });
    await asentar(fixture);
    expect(el.querySelectorAll('.rupe-dot')).toHaveLength(1);
    expect(campoDireccion(el)?.value).toBe('Calle Guardada 5\nCentro');
    expect(geocoder.direccionDe).not.toHaveBeenCalled();

    control.reset();
    await asentar(fixture);
    expect(el.querySelector('.rupe-dot')).toBeNull();
    expect(campoDireccion(el)).toBeNull();
    expect(el.textContent).toContain('Haz clic en el mapa');
  });

  it('es un cuadro de texto multilínea (como Observaciones) y lo escrito en varias líneas se guarda separado por comas', async () => {
    const { fixture, el, control } = await render();
    clickMap(el);
    await asentar(fixture);

    const campo = campoDireccion(el)!;
    expect(campo.tagName).toBe('TEXTAREA');
    campo.value = 'Calle Reforma 8\nIztapalapa\n\nC.P. 09000';
    campo.dispatchEvent(new Event('input'));
    expect(control.value?.direccion).toBe('Calle Reforma 8, Iztapalapa, C.P. 09000');
    expect(campo.value).toBe('Calle Reforma 8\nIztapalapa\n\nC.P. 09000'); // no se reescribe lo que la persona teclea
  });

  describe('punto de referencia (último lugar visto del reporte)', () => {
    async function renderReferencia() {
      const fixture = TestBed.createComponent(HostReferenciaComponent);
      await fixture.whenStable();
      const el = fixture.nativeElement as HTMLElement;
      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(el.querySelector('.leaflet-container')).not.toBeNull();
        expect(el.querySelector('.rupe-dot-rojo')).not.toBeNull();
      });
      return { fixture, el, host: fixture.componentInstance };
    }

    it('muestra el último lugar visto como un punto rojo fijo, con etiqueta y leyenda, sin coordenadas', async () => {
      const { el } = await renderReferencia();
      expect(el.querySelectorAll('.rupe-dot-rojo')).toHaveLength(1);
      expect(el.querySelector('.rupe-dot-azul')).toBeNull(); // todavía no se elige el lugar del avistamiento
      expect(el.querySelector('.leaflet-tooltip')?.textContent).toContain('Último lugar visto');
      expect(el.querySelector('.leyenda')?.textContent).toContain(
        'Último lugar donde se vio a la mascota',
      );
      expect(el.querySelector('.leyenda')?.textContent).toContain('El lugar de tu avistamiento');
      expect(el.textContent).not.toMatch(/\d{2}\.\d{4,}/);
      // No se puede mover ni seleccionar: no es interactivo.
      expect(el.querySelector('.rupe-dot-rojo')!.classList.contains('leaflet-interactive')).toBe(
        false,
      );
    });

    it('al elegir el lugar del avistamiento (azul) el punto rojo de referencia se conserva', async () => {
      const { fixture, el } = await renderReferencia();
      clickMap(el);
      await asentar(fixture);
      expect(el.querySelectorAll('.rupe-dot-rojo')).toHaveLength(1);
      expect(el.querySelectorAll('.rupe-dot-azul')).toHaveLength(1);
      expect(el.querySelector('.rupe-dot-azul')!.classList.contains('leaflet-interactive')).toBe(
        true,
      ); // este sí se arrastra
    });

    it('sigue al reporte elegido y desaparece, con su leyenda, cuando ya no hay referencia', async () => {
      const { fixture, el, host } = await renderReferencia();
      const etiquetas = () => el.querySelectorAll('.leaflet-tooltip').length;
      // Leaflet desvanece la etiqueta vieja durante 200 ms antes de retirarla: se espera a que termine.
      const esperar = (comprobacion: () => void) =>
        vi.waitFor(() => {
          fixture.detectChanges();
          comprobacion();
        });

      host.referencia.set({ lat: 19.3727, lng: -99.1587 }); // otro reporte
      await asentar(fixture);
      await esperar(() => expect(etiquetas()).toBe(1));
      expect(el.querySelectorAll('.rupe-dot-rojo')).toHaveLength(1);
      expect(el.querySelector('.leaflet-tooltip')?.textContent).toContain('Último lugar visto');

      host.referencia.set(null);
      await asentar(fixture);
      await esperar(() => expect(etiquetas()).toBe(0));
      expect(el.querySelector('.rupe-dot-rojo')).toBeNull();
      expect(el.querySelector('.leyenda')).toBeNull();
    });
  });

  describe('etiqueta del punto de referencia', () => {
    async function renderEtiqueta() {
      const fixture = TestBed.createComponent(HostReferenciaComponent);
      await fixture.whenStable();
      const el = fixture.nativeElement as HTMLElement;
      const etiquetas = () =>
        Array.from(el.querySelectorAll('.leaflet-tooltip')).map((t) => t.textContent?.trim());
      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(etiquetas()).toHaveLength(1);
      });
      return { fixture, el, host: fixture.componentInstance, etiquetas };
    }

    it('muestra la fecha y hora en que se vio por última vez y se actualiza al cambiar de reporte', async () => {
      const { fixture, host, etiquetas } = await renderEtiqueta();
      expect(etiquetas()).toEqual(['Último lugar visto · 15/11/2026 18:30']);

      host.referencia.set({ lat: 19.3727, lng: -99.1587 });
      host.etiqueta.set('Último lugar visto · 17/11/2026 09:15');
      // La etiqueta vieja se desvanece 200 ms antes de retirarse.
      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(etiquetas()).toEqual(['Último lugar visto · 17/11/2026 09:15']);
      });
    });

    it('el texto de la etiqueta se muestra como texto, aunque incluya caracteres de HTML', async () => {
      const { fixture, el, host, etiquetas } = await renderEtiqueta();
      host.etiqueta.set('Visto <b>ayer</b>');
      await vi.waitFor(() => {
        fixture.detectChanges();
        expect(etiquetas()).toEqual(['Visto <b>ayer</b>']);
      });
      expect(el.querySelector('.leaflet-tooltip b')).toBeNull();
    });
  });
});
