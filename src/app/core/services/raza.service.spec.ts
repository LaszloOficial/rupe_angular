import { TestBed } from '@angular/core/testing';
import { RazaService } from './raza.service';

describe('RazaService', () => {
  let service: RazaService;
  beforeEach(() => (service = TestBed.inject(RazaService)));

  it('carga las 29 razas del script SQL', () => {
    expect(service.razas()).toHaveLength(29);
    expect(service.byId(17)?.nombre).toBe('Labrador Retriever');
  });

  it('agrega, actualiza y elimina una raza sin mascotas', () => {
    expect(service.guardar(null, ' Beagle Mini ', ' Sabueso pequeño ').ok).toBe(true);
    const nueva = service.razas().find((r) => r.nombre === 'Beagle Mini')!;
    expect(nueva.descripcion).toBe('Sabueso pequeño');

    expect(service.guardar(nueva.id, 'Beagle Mini', 'Sabueso de talla pequeña').ok).toBe(true);
    expect(service.byId(nueva.id)?.descripcion).toBe('Sabueso de talla pequeña');

    expect(service.eliminar(nueva.id).ok).toBe(true);
    expect(service.byId(nueva.id)).toBeUndefined();
  });

  it('exige nombre y descripción respetando los límites de las columnas', () => {
    expect(service.guardar(null, '', 'x')).toMatchObject({ ok: false });
    expect(service.guardar(null, 'Nueva', '')).toEqual({
      ok: false,
      error: 'Escribe la descripción de la raza.',
    });
    expect(service.guardar(null, 'a'.repeat(26), 'x')).toMatchObject({ ok: false });
    expect(service.guardar(null, 'Nueva', 'a'.repeat(101))).toMatchObject({ ok: false });
  });

  it('nombre y descripción son únicos sin importar mayúsculas ni acentos', () => {
    expect(service.guardar(null, 'DALMATA', 'otra')).toEqual({
      ok: false,
      error: 'Ya existe una raza con ese nombre.',
    });
    const descripcion = service.byId(7)!.descripcion.toUpperCase();
    expect(service.guardar(null, 'Otra raza', descripcion)).toEqual({
      ok: false,
      error: 'Ya existe una raza con esa descripción.',
    });
    // Editar una raza conservando su propio nombre sí es válido.
    expect(service.guardar(7, 'chihuahua', 'Perro muy pequeño').ok).toBe(true);
  });

  it('no elimina una raza que tiene mascotas registradas', () => {
    expect(service.eliminar(17)).toEqual({
      ok: false,
      error: 'No se puede eliminar la raza porque hay mascotas registradas con ella.',
    });
    expect(service.byId(17)).toBeDefined();
  });
});
