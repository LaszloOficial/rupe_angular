import { Injectable, computed, inject, signal } from '@angular/core';
import { INITIAL_REPORTS } from '../mock-data';
import { NewSighting, Report, Result, Sighting, fail, ok } from '../models';
import { todayIso } from '../utils';
import { PetService } from './pet.service';

export interface NewReport {
  petId: number;
  place: string;
  date: string;
}

@Injectable({ providedIn: 'root' })
export class ReportService {
  private readonly pets = inject(PetService);

  readonly reports = signal<Report[]>(INITIAL_REPORTS);
  readonly activeReports = computed(() => this.reports().filter((r) => r.status === 'Activo'));
  readonly sightingCount = computed(() =>
    this.reports().reduce((n, r) => n + r.sightings.length, 0),
  );

  forUser(username: string): Report[] {
    return this.reports().filter((r) => r.user === username);
  }

  findByFolio(folio: string): Report | undefined {
    const wanted = folio.trim().toLowerCase();
    return wanted ? this.reports().find((r) => r.id.toLowerCase() === wanted) : undefined;
  }

  create(input: NewReport, user: string): Result<Report> {
    if (!input.date || input.date > todayIso())
      return fail('Selecciona una fecha válida, que no sea futura.');
    const pet = this.pets.byId(input.petId);
    if (!pet) return fail('Selecciona una mascota registrada para crear el reporte.');

    const next =
      Math.max(0, ...this.reports().map((r) => Number(r.id.replace('RU-', '')) || 0)) + 1;
    const report: Report = {
      id: 'RU-' + String(next).padStart(3, '0'),
      petId: pet.id,
      pet: pet.name,
      place: input.place.trim() || 'Ciudad de México',
      date: input.date,
      status: 'Activo',
      user: user || 'tutor',
      sightings: [],
    };
    this.reports.update((list) => [...list, report]);
    return ok(report);
  }

  /** Devuelve el folio canónico del reporte al que se agregó el avistamiento. */
  addSighting(folio: string, data: NewSighting): Result<string> {
    if (!folio.trim()) return fail('Debes ingresar el folio del reporte.');
    const report = this.findByFolio(folio);
    if (!report)
      return fail('No existe un reporte con ese folio. Verifica el número e inténtalo nuevamente.');
    if (report.status !== 'Activo')
      return fail('No se pueden registrar avistamientos en reportes que no estén activos.');
    if (data.date && data.date > todayIso())
      return fail('La fecha del avistamiento no puede ser futura.');

    const sighting: Sighting = {
      ...data,
      id: Date.now(),
      date: data.date || todayIso(),
      place: data.place.trim() || 'Sin ubicación',
      reporter: data.reporter.trim() || 'No especificado',
      notes: data.notes.trim(),
    };
    this.reports.update((list) =>
      list.map((r) => (r.id === report.id ? { ...r, sightings: [...r.sightings, sighting] } : r)),
    );
    return ok(report.id);
  }

  cancel(id: string): boolean {
    const target = this.reports().find((r) => r.id === id);
    if (target?.status !== 'Activo') return false;
    this.reports.update((list) =>
      list.map((r) => (r.id === id ? { ...r, status: 'Cancelado' } : r)),
    );
    return true;
  }
}
