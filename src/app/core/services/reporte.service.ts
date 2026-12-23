import { Injectable, computed, inject, signal } from '@angular/core';
import { INITIAL_HISTORIAL, INITIAL_REPORTES } from '../mock-data';
import {
  Avistamiento,
  NuevoAvistamiento,
  Punto,
  Reporte,
  ReporteHistorial,
  Result,
  fail,
  ok,
} from '../models';
import { esPuntoValido, formatFecha, nextId, nowLocalIso, parseFolio } from '../utils';
import { MascotaService } from './mascota.service';

export interface NuevoReporte {
  mascotaId: number;
  fechaVistoUltimaVez: string;
  lugarVistoUltimaVez: Punto;
  /** Dirección aproximada del lugar (opcional). */
  direccionVistoUltimaVez?: string | null;
  recompensa: number | null;
}

const MAX_DIRECCION = 255;
const limpio = (s: string | null | undefined): string | null => s?.trim() || null;

@Injectable({ providedIn: 'root' })
export class ReporteService {
  private readonly mascotas = inject(MascotaService);

  readonly reportes = signal<Reporte[]>(INITIAL_REPORTES);
  readonly historial = signal<ReporteHistorial[]>(INITIAL_HISTORIAL);
  readonly activos = computed(() => this.reportes().filter((r) => r.estado === 'Activo'));
  readonly totalAvistamientos = computed(() =>
    this.reportes().reduce((n, r) => n + r.avistamientos.length, 0),
  );

  /** Reportes de las mascotas de un usuario (reporte → mascota → usuario). */
  deUsuario(usuarioId: number): Reporte[] {
    return this.reportes().filter((r) => this.mascotas.byId(r.mascotaId)?.usuarioId === usuarioId);
  }

  porId(id: number): Reporte | undefined {
    return this.reportes().find((r) => r.id === id);
  }

  /** Acepta «RU-001», «ru-1» o «1». */
  porFolio(folio: string): Reporte | undefined {
    const id = parseFolio(folio);
    return id === null ? undefined : this.porId(id);
  }

  historialDe(reporteId: number): ReporteHistorial[] {
    return this.historial().filter((h) => h.reporteId === reporteId);
  }

  /** Valida fecha, lugar y dirección de un reporte (sin necesitar que la mascota exista aún). Devuelve el error, o null si es válido. */
  validar(
    data: Pick<
      NuevoReporte,
      'fechaVistoUltimaVez' | 'lugarVistoUltimaVez' | 'direccionVistoUltimaVez'
    >,
  ): string | null {
    if (!data.fechaVistoUltimaVez || data.fechaVistoUltimaVez > nowLocalIso()) {
      return 'Selecciona una fecha y hora válidas, que no sean futuras.';
    }
    if (!esPuntoValido(data.lugarVistoUltimaVez))
      return 'Indica el lugar donde se vio por última vez a la mascota.';
    if ((data.direccionVistoUltimaVez?.trim().length ?? 0) > MAX_DIRECCION) {
      return `La dirección no puede exceder ${MAX_DIRECCION} caracteres.`;
    }
    return null;
  }

  crear(data: NuevoReporte): Result<Reporte> {
    const error = this.validar(data);
    if (error) return fail(error);
    if (!this.mascotas.byId(data.mascotaId))
      return fail('Selecciona una mascota registrada para crear el reporte.');

    const ahora = nowLocalIso();
    const reporte: Reporte = {
      ...data,
      direccionVistoUltimaVez: limpio(data.direccionVistoUltimaVez),
      id: nextId(this.reportes()),
      estado: 'Activo',
      fechaCreacion: ahora,
      fechaModificacion: ahora,
      avistamientos: [],
    };
    this.reportes.update((list) => [...list, reporte]);
    this.registrarEvento({
      reporteId: reporte.id,
      tipoEvento: 'Creación',
      estadoAnterior: null,
      estadoNuevo: 'Activo',
      recompensaAnterior: null,
      recompensaNueva: reporte.recompensa,
    });
    return ok(reporte);
  }

  /** Devuelve el id del reporte al que se agregó el avistamiento. */
  agregarAvistamiento(folio: string, data: NuevoAvistamiento): Result<number> {
    if (!folio.trim()) return fail('Debes ingresar el folio del reporte.');
    const reporte = this.porFolio(folio);
    if (!reporte)
      return fail('No existe un reporte con ese folio. Verifica el número e inténtalo nuevamente.');
    if (reporte.estado !== 'Activo')
      return fail('No se pueden registrar avistamientos en reportes que no estén activos.');
    if (!data.fecha) return fail('Indica la fecha y hora del avistamiento.');
    if (data.fecha > nowLocalIso()) return fail('La fecha del avistamiento no puede ser futura.');
    if (data.fecha < reporte.fechaVistoUltimaVez) {
      return fail(
        `La fecha del avistamiento no puede ser anterior a la del reporte (${formatFecha(reporte.fechaVistoUltimaVez)}).`,
      );
    }
    if (!esPuntoValido(data.lugar)) return fail('Indica el lugar donde viste a la mascota.');
    if ((data.direccionLugar?.trim().length ?? 0) > MAX_DIRECCION) {
      return fail(`La dirección no puede exceder ${MAX_DIRECCION} caracteres.`);
    }

    const todos = this.reportes().flatMap((r) => r.avistamientos);
    const avistamiento: Avistamiento = {
      ...data,
      id: nextId(todos),
      reporteId: reporte.id,
      fechaCreacion: nowLocalIso(),
      direccionLugar: limpio(data.direccionLugar),
      nombre: limpio(data.nombre),
      apellidoPaterno: limpio(data.apellidoPaterno),
      apellidoMaterno: limpio(data.apellidoMaterno),
      telefono: limpio(data.telefono),
      email: limpio(data.email),
      direccion: limpio(data.direccion),
      observaciones: limpio(data.observaciones),
    };
    this.reportes.update((list) =>
      list.map((r) =>
        r.id === reporte.id ? { ...r, avistamientos: [...r.avistamientos, avistamiento] } : r,
      ),
    );
    return ok(reporte.id);
  }

  cancelar(id: number): boolean {
    const reporte = this.porId(id);
    if (reporte?.estado !== 'Activo') return false;
    this.reportes.update((list) =>
      list.map((r) =>
        r.id === id ? { ...r, estado: 'Cancelado', fechaModificacion: nowLocalIso() } : r,
      ),
    );
    this.registrarEvento({
      reporteId: id,
      tipoEvento: 'Modificación',
      estadoAnterior: 'Activo',
      estadoNuevo: 'Cancelado',
      recompensaAnterior: reporte.recompensa,
      recompensaNueva: reporte.recompensa,
    });
    return true;
  }

  /** Imita el trigger `Reporte_historial_after_*` de la base de datos. */
  private registrarEvento(evento: Omit<ReporteHistorial, 'id' | 'fechaEvento'>): void {
    this.historial.update((list) => [
      ...list,
      { ...evento, id: nextId(list), fechaEvento: nowLocalIso() },
    ]);
  }
}
