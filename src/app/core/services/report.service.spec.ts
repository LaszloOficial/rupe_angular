import { TestBed } from '@angular/core/testing';
import { NewSighting } from '../models';
import { ReportService } from './report.service';

const sighting = (over: Partial<NewSighting> = {}): NewSighting => ({
  date: '',
  place: '',
  reporter: '',
  phone: '',
  email: '',
  notes: '',
  ...over,
});

describe('ReportService', () => {
  let service: ReportService;
  beforeEach(() => (service = TestBed.inject(ReportService)));

  it('genera el siguiente folio consecutivo', () => {
    const result = service.create({ petId: 1, place: 'Tlalpan', date: '2026-11-20' }, 'tutor');
    expect(result.ok && result.value.id).toBe('RU-004');
  });

  it('rechaza fechas futuras o ausentes al crear un reporte', () => {
    const future = service.create({ petId: 1, place: '', date: '2999-01-01' }, 'tutor');
    expect(future).toEqual({ ok: false, error: 'Selecciona una fecha válida, que no sea futura.' });
    expect(service.create({ petId: 1, place: '', date: '' }, 'tutor').ok).toBe(false);
  });

  it('usa "Ciudad de México" cuando no se indica ubicación', () => {
    const result = service.create({ petId: 2, place: '  ', date: '2026-11-20' }, 'tutor');
    expect(result.ok && result.value.place).toBe('Ciudad de México');
  });

  it('agrega avistamientos sin importar mayúsculas en el folio', () => {
    const result = service.addSighting(
      ' ru-001 ',
      sighting({ place: 'Coyoacán', notes: 'Con collar rojo' }),
    );
    expect(result).toEqual({ ok: true, value: 'RU-001' });
    expect(service.findByFolio('RU-001')?.sightings).toHaveLength(1);
    expect(service.sightingCount()).toBe(1);
  });

  it('valida folio vacío, inexistente y reportes no activos', () => {
    expect(service.addSighting('', sighting())).toMatchObject({
      ok: false,
      error: 'Debes ingresar el folio del reporte.',
    });
    expect(service.addSighting('RU-999', sighting())).toMatchObject({ ok: false });
    expect(service.addSighting('RU-003', sighting())).toMatchObject({
      ok: false,
      error: 'No se pueden registrar avistamientos en reportes que no estén activos.',
    });
  });

  it('cancela solo reportes activos', () => {
    expect(service.cancel('RU-001')).toBe(true);
    expect(service.findByFolio('RU-001')?.status).toBe('Cancelado');
    expect(service.cancel('RU-003')).toBe(false);
  });

  it('el tutor solo ve sus reportes', () => {
    expect(service.forUser('tutor')).toHaveLength(3);
    expect(service.forUser('otro')).toHaveLength(0);
  });
});
