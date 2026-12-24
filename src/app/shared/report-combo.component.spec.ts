import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { OpcionReporte, ReportComboComponent } from './report-combo.component';

const OPCIONES: OpcionReporte[] = [
  { folio: 'RU-001', mascota: 'Max', estado: 'Activo', activo: true },
  { folio: 'RU-002', mascota: 'Luna', estado: 'Activo', activo: true },
  { folio: 'RU-003', mascota: 'Luna', estado: 'Resuelto', activo: false },
  { folio: 'RU-004', mascota: 'Rocky', estado: 'Cancelado', activo: false },
];

@Component({
  imports: [ReactiveFormsModule, ReportComboComponent],
  template: `<form><app-report-combo [opciones]="opciones" [formControl]="control" /></form>`,
})
class HostComponent {
  opciones = OPCIONES;
  readonly control = new FormControl('', { nonNullable: true });
}

describe('ReportComboComponent (autocompletado)', () => {
  async function render() {
    const fixture = TestBed.createComponent(HostComponent);
    await fixture.whenStable();
    const el = fixture.nativeElement as HTMLElement;
    const entrada = el.querySelector<HTMLInputElement>('input')!;
    return { fixture, el, entrada, control: fixture.componentInstance.control };
  }
  const abrir = (entrada: HTMLInputElement) => entrada.dispatchEvent(new Event('focus'));
  const escribir = (entrada: HTMLInputElement, texto: string) => {
    entrada.value = texto;
    entrada.dispatchEvent(new Event('input'));
  };
  const tecla = (entrada: HTMLInputElement, key: string) => {
    const evento = new KeyboardEvent('keydown', { key, bubbles: true, cancelable: true });
    entrada.dispatchEvent(evento);
    return evento;
  };
  const opciones = (el: HTMLElement) =>
    Array.from(el.querySelectorAll('[role=option]')).map((o) => o.textContent?.trim());

  it('al enfocar muestra todos los reportes en dos grupos, con su nombre de mascota y estado', async () => {
    const { fixture, el, entrada } = await render();
    abrir(entrada);
    fixture.detectChanges();

    expect(
      Array.from(el.querySelectorAll('.combo-titulo')).map((t) => t.textContent?.trim()),
    ).toEqual(['Reportes activos', 'Reportes inactivos (no admiten avistamientos)']);
    expect(opciones(el)).toEqual([
      'RU-001 · Max',
      'RU-002 · Luna',
      'RU-003 · Luna — Resuelto',
      'RU-004 · Rocky — Cancelado',
    ]);
    expect(el.querySelectorAll('.opcion-activa')).toHaveLength(2);
    expect(el.querySelectorAll('.opcion-inactiva')).toHaveLength(2);
    expect(entrada.getAttribute('aria-expanded')).toBe('true');
    // Los títulos de grupo no se ven más pequeños que los nombres de los reportes.
    const tamano = (e: Element) => parseFloat(getComputedStyle(e).fontSize);
    expect(tamano(el.querySelector('.combo-titulo')!)).toBeGreaterThanOrEqual(
      tamano(el.querySelector('[role=option]')!),
    );
  });

  it('al escribir filtra por folio, nombre o estado, sin importar mayúsculas, acentos ni guiones', async () => {
    const { fixture, el, entrada } = await render();
    abrir(entrada);

    escribir(entrada, 'LUNA');
    fixture.detectChanges();
    expect(opciones(el)).toEqual(['RU-002 · Luna', 'RU-003 · Luna — Resuelto']);

    escribir(entrada, 'ru004');
    fixture.detectChanges();
    expect(opciones(el)).toEqual(['RU-004 · Rocky — Cancelado']);
    expect(el.querySelectorAll('.combo-titulo')).toHaveLength(1); // el grupo vacío se oculta

    escribir(entrada, 'resuelto');
    fixture.detectChanges();
    expect(opciones(el)).toEqual(['RU-003 · Luna — Resuelto']);

    escribir(entrada, 'luna activo');
    fixture.detectChanges();
    expect(opciones(el)).toEqual(['RU-002 · Luna']);

    escribir(entrada, 'xyz');
    fixture.detectChanges();
    expect(opciones(el)).toEqual([]);
    expect(el.querySelector('.combo-vacio')?.textContent).toContain(
      'No hay reportes que coincidan',
    );
  });

  it('al elegir una opción guarda el folio, muestra su etiqueta y toma el color del reporte', async () => {
    const { fixture, el, entrada, control } = await render();
    abrir(entrada);
    fixture.detectChanges();
    el.querySelectorAll<HTMLElement>('[role=option]')[1].click(); // RU-002 (activo)
    fixture.detectChanges();

    expect(control.value).toBe('RU-002');
    expect(entrada.value).toBe('RU-002 · Luna');
    expect(el.querySelector('[role=listbox]')).toBeNull();
    expect(entrada.classList.contains('estado-activo')).toBe(true);

    abrir(entrada); // vuelve a abrir mostrando todo, aunque haya una selección
    entrada.dispatchEvent(new Event('blur'));
    entrada.dispatchEvent(new Event('focus'));
    fixture.detectChanges();
    expect(opciones(el)).toHaveLength(4);
    el.querySelectorAll<HTMLElement>('[role=option]')[2].click(); // RU-003 (inactivo)
    fixture.detectChanges();
    expect(control.value).toBe('RU-003');
    expect(entrada.value).toBe('RU-003 · Luna — Resuelto');
    expect(entrada.classList.contains('estado-inactivo')).toBe(true);
    expect(entrada.classList.contains('estado-activo')).toBe(false);
  });

  it('los textos fijos (ayuda y títulos de grupo) no toman el color del reporte elegido', async () => {
    const { fixture, el, entrada } = await render();
    abrir(entrada);
    fixture.detectChanges();
    el.querySelector<HTMLElement>('.opcion-activa')!.click();
    abrir(entrada);
    entrada.dispatchEvent(new Event('blur'));
    entrada.dispatchEvent(new Event('focus'));
    fixture.detectChanges();

    expect(entrada.placeholder).toBe('Selecciona un reporte');
    for (const titulo of Array.from(el.querySelectorAll('.combo-titulo'))) {
      expect(
        titulo.closest('.estado-activo, .estado-inactivo, .opcion-activa, .opcion-inactiva'),
      ).toBeNull();
    }
  });

  it('con el teclado: flechas para moverse, Enter para elegir, Escape para cerrar; Enter nunca envía el formulario', async () => {
    const { fixture, el, entrada, control } = await render();
    const enviar = vi.fn();
    el.querySelector('form')!.addEventListener('submit', enviar);

    tecla(entrada, 'ArrowDown'); // abre la lista
    fixture.detectChanges();
    expect(entrada.getAttribute('aria-expanded')).toBe('true');
    tecla(entrada, 'ArrowDown');
    tecla(entrada, 'ArrowDown');
    fixture.detectChanges();
    expect(entrada.getAttribute('aria-activedescendant')).toBe(
      el.querySelectorAll('[role=option]')[2].id,
    );
    expect(el.querySelector('.resaltada')?.textContent).toContain('RU-003');

    const enter = tecla(entrada, 'Enter');
    fixture.detectChanges();
    expect(enter.defaultPrevented).toBe(true);
    expect(control.value).toBe('RU-003');
    expect(enviar).not.toHaveBeenCalled();

    tecla(entrada, 'ArrowUp');
    fixture.detectChanges();
    expect(el.querySelector('[role=listbox]')).not.toBeNull();
    tecla(entrada, 'Escape');
    fixture.detectChanges();
    expect(el.querySelector('[role=listbox]')).toBeNull();
    expect(entrada.value).toBe('RU-003 · Luna — Resuelto'); // Escape conserva la selección
  });

  it('editar el texto anula la selección; al salir, un folio completo escrito se acepta y lo demás se descarta', async () => {
    const { fixture, el, entrada, control } = await render();
    abrir(entrada);
    fixture.detectChanges();
    el.querySelector<HTMLElement>('[role=option]')!.click();
    fixture.detectChanges();
    expect(control.value).toBe('RU-001');

    escribir(entrada, 'RU-00'); // editar: ya no hay selección
    fixture.detectChanges();
    expect(control.value).toBe('');
    entrada.dispatchEvent(new Event('blur')); // texto incompleto: se descarta
    fixture.detectChanges();
    expect(entrada.value).toBe('');
    expect(control.value).toBe('');

    abrir(entrada);
    escribir(entrada, 'ru-002'); // folio completo, sin elegir de la lista
    entrada.dispatchEvent(new Event('blur'));
    fixture.detectChanges();
    expect(control.value).toBe('RU-002');
    expect(entrada.value).toBe('RU-002 · Luna');
  });

  it('un clic fuera cierra la lista; setValue y reset actualizan el cuadro', async () => {
    const { fixture, el, entrada, control } = await render();
    abrir(entrada);
    fixture.detectChanges();
    expect(el.querySelector('[role=listbox]')).not.toBeNull();
    document.body.click();
    fixture.detectChanges();
    expect(el.querySelector('[role=listbox]')).toBeNull();

    control.setValue('RU-004');
    fixture.detectChanges();
    expect(entrada.value).toBe('RU-004 · Rocky — Cancelado');
    control.reset();
    fixture.detectChanges();
    expect(entrada.value).toBe('');
  });

  it('el cursor sobre una opción la resalta igual que las flechas, y el teclado sigue desde ahí', async () => {
    const { fixture, el, entrada } = await render();
    abrir(entrada);
    fixture.detectChanges();
    const items = el.querySelectorAll<HTMLElement>('[role=option]');

    items[2].dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
    fixture.detectChanges();
    expect(el.querySelectorAll('.resaltada')).toHaveLength(1); // un solo resaltado a la vez
    expect(el.querySelector('.resaltada')).toBe(items[2]);
    expect(entrada.getAttribute('aria-activedescendant')).toBe(items[2].id);

    tecla(entrada, 'ArrowDown');
    fixture.detectChanges();
    expect(el.querySelector('.resaltada')).toBe(items[3]);

    items[0].dispatchEvent(new MouseEvent('mousemove', { bubbles: true }));
    fixture.detectChanges();
    expect(el.querySelector('.resaltada')).toBe(items[0]);
  });
});
