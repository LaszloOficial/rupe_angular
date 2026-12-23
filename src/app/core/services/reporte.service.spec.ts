import { TestBed } from '@angular/core/testing';
import { NuevoAvistamiento } from '../models';
import { ReporteService } from './reporte.service';

const lugar = { lat: 19.4, lng: -99.1 };
const avistamiento = (over: Partial<NuevoAvistamiento> = {}): NuevoAvistamiento => ({
  fecha: '2026-11-20T10:00',
  lugar,
  direccionLugar: null,
  nombre: null,
  apellidoPaterno: null,
  apellidoMaterno: null,
  telefono: null,
  email: null,
  direccion: null,
  observaciones: null,
  fotos: [],
  ...over,
});

describe('ReporteService', () => {
  let service: ReporteService;
  beforeEach(() => (service = TestBed.inject(ReporteService)));

  it('crea reportes con id consecutivo y registra la creación en el historial', () => {
    const result = service.crear({
      mascotaId: 1,
      fechaVistoUltimaVez: '2026-11-20T10:00',
      lugarVistoUltimaVez: lugar,
      recompensa: 300,
    });
    expect(result.ok && result.value.id).toBe(4);
    expect(service.historialDe(4)).toMatchObject([
      { tipoEvento: 'Creación', estadoNuevo: 'Activo', recompensaNueva: 300 },
    ]);
  });

  it('rechaza fecha futura o ausente, lugar inválido y mascota inexistente', () => {
    const base = {
      mascotaId: 1,
      fechaVistoUltimaVez: '2026-11-20T10:00',
      lugarVistoUltimaVez: lugar,
      recompensa: null,
    };
    expect(service.crear({ ...base, fechaVistoUltimaVez: '2999-01-01T00:00' })).toMatchObject({
      ok: false,
    });
    expect(service.crear({ ...base, fechaVistoUltimaVez: '' })).toMatchObject({ ok: false });
    expect(service.crear({ ...base, lugarVistoUltimaVez: { lat: 200, lng: 0 } })).toMatchObject({
      ok: false,
    });
    expect(service.crear({ ...base, mascotaId: 99 })).toMatchObject({ ok: false });
    expect(service.reportes()).toHaveLength(3);
  });

  it('agrega avistamientos con el folio en cualquier formato y guarda vacíos como null', () => {
    const result = service.agregarAvistamiento(
      ' ru-1 ',
      avistamiento({ nombre: '  ', observaciones: ' Con collar rojo ', telefono: '' }),
    );
    expect(result).toEqual({ ok: true, value: 1 });
    const [a] = service.porId(1)!.avistamientos;
    expect(a).toMatchObject({
      id: 1,
      reporteId: 1,
      nombre: null,
      telefono: null,
      observaciones: 'Con collar rojo',
    });
    expect(service.totalAvistamientos()).toBe(1);
  });

  it('valida folio, estado del reporte, fecha y lugar del avistamiento', () => {
    expect(service.agregarAvistamiento('', avistamiento())).toMatchObject({
      ok: false,
      error: 'Debes ingresar el folio del reporte.',
    });
    expect(service.agregarAvistamiento('RU-999', avistamiento())).toMatchObject({ ok: false });
    expect(service.agregarAvistamiento('RU-003', avistamiento())).toMatchObject({
      ok: false,
      error: 'No se pueden registrar avistamientos en reportes que no estén activos.',
    });
    expect(service.agregarAvistamiento('RU-001', avistamiento({ fecha: '' }))).toMatchObject({
      ok: false,
    });
    expect(
      service.agregarAvistamiento('RU-001', avistamiento({ fecha: '2999-01-01T00:00' })),
    ).toMatchObject({
      ok: false,
      error: 'La fecha del avistamiento no puede ser futura.',
    });
    expect(
      service.agregarAvistamiento('RU-001', avistamiento({ lugar: { lat: NaN, lng: 0 } })),
    ).toMatchObject({ ok: false });
  });

  it('cancela solo reportes activos y lo registra en el historial', () => {
    expect(service.cancelar(1)).toBe(true);
    expect(service.porId(1)?.estado).toBe('Cancelado');
    expect(service.historialDe(1).at(-1)).toMatchObject({
      tipoEvento: 'Modificación',
      estadoAnterior: 'Activo',
      estadoNuevo: 'Cancelado',
    });
    expect(service.cancelar(3)).toBe(false);
    expect(service.cancelar(1)).toBe(false);
  });

  it('cada usuario ve los reportes de sus mascotas', () => {
    expect(service.deUsuario(2)).toHaveLength(3);
    expect(service.deUsuario(3)).toHaveLength(0);
    expect(service.deUsuario(1)).toHaveLength(0);
  });

  it('validar revisa fecha y lugar sin necesitar que la mascota exista todavía', () => {
    const base = { fechaVistoUltimaVez: '2026-11-20T10:00', lugarVistoUltimaVez: lugar };
    expect(service.validar(base)).toBeNull();
    expect(service.validar({ ...base, fechaVistoUltimaVez: '2999-01-01T00:00' })).toContain(
      'no sean futuras',
    );
    expect(service.validar({ ...base, fechaVistoUltimaVez: '' })).toContain('fecha y hora');
    expect(service.validar({ ...base, lugarVistoUltimaVez: { lat: 100, lng: 0 } })).toContain(
      'lugar',
    );
  });

  it('guarda la dirección aproximada del reporte y del avistamiento (vacía → null)', () => {
    const r = service.crear({
      mascotaId: 1,
      fechaVistoUltimaVez: '2026-11-20T10:00',
      lugarVistoUltimaVez: lugar,
      direccionVistoUltimaVez: '  Av. Universidad 1000, Del Carmen  ',
      recompensa: null,
    });
    expect(r.ok && r.value.direccionVistoUltimaVez).toBe('Av. Universidad 1000, Del Carmen');
    const sin = service.crear({
      mascotaId: 1,
      fechaVistoUltimaVez: '2026-11-20T10:00',
      lugarVistoUltimaVez: lugar,
      recompensa: null,
    });
    expect(sin.ok && sin.value.direccionVistoUltimaVez).toBeNull();

    service.agregarAvistamiento('RU-001', avistamiento({ direccionLugar: ' Calle Xola 500 ' }));
    expect(service.porId(1)!.avistamientos[0].direccionLugar).toBe('Calle Xola 500');
  });

  it('rechaza direcciones de más de 255 caracteres (límite de la columna)', () => {
    const larga = 'x'.repeat(256);
    expect(
      service.validar({
        fechaVistoUltimaVez: '2026-11-20T10:00',
        lugarVistoUltimaVez: lugar,
        direccionVistoUltimaVez: larga,
      }),
    ).toContain('255');
    expect(
      service.agregarAvistamiento('RU-001', avistamiento({ direccionLugar: larga })),
    ).toMatchObject({ ok: false });
  });

  it('el avistamiento no puede ser anterior a la fecha del reporte (RU-001: 15/11/2026 18:30)', () => {
    const antes = service.agregarAvistamiento(
      'RU-001',
      avistamiento({ fecha: '2026-11-15T18:29' }),
    );
    expect(antes).toEqual({
      ok: false,
      error: 'La fecha del avistamiento no puede ser anterior a la del reporte (15/11/2026 18:30).',
    });
    expect(
      service.agregarAvistamiento('RU-001', avistamiento({ fecha: '2026-11-15T18:30' })).ok,
    ).toBe(true); // justo en el límite
  });
});
