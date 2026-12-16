import { Injectable, inject, signal } from '@angular/core';
import { INITIAL_RAZAS } from '../mock-data';
import { Raza, Result, fail, ok } from '../models';
import { nextId, normalizar } from '../utils';
import { MascotaService } from './mascota.service';

@Injectable({ providedIn: 'root' })
export class RazaService {
  private readonly mascotas = inject(MascotaService);

  readonly razas = signal<Raza[]>(INITIAL_RAZAS);

  byId(id: number): Raza | undefined {
    return this.razas().find((r) => r.id === id);
  }

  /** Crea la raza (id = null) o actualiza la existente. Aplica las mismas reglas que la tabla `raza`. */
  guardar(id: number | null, nombre: string, descripcion: string): Result {
    const n = nombre.trim();
    const d = descripcion.trim();
    if (!n) return fail('Escribe el nombre de la raza.');
    if (n.length > 25) return fail('El nombre de la raza no puede exceder 25 caracteres.');
    if (!d) return fail('Escribe la descripción de la raza.');
    if (d.length > 100) return fail('La descripción no puede exceder 100 caracteres.');

    // Nombre y descripción son únicos, sin distinguir mayúsculas ni acentos.
    const otras = this.razas().filter((r) => r.id !== id);
    if (otras.some((r) => normalizar(r.nombre) === normalizar(n)))
      return fail('Ya existe una raza con ese nombre.');
    if (otras.some((r) => normalizar(r.descripcion) === normalizar(d)))
      return fail('Ya existe una raza con esa descripción.');

    if (id === null) {
      this.razas.update((list) => [...list, { id: nextId(list), nombre: n, descripcion: d }]);
    } else {
      this.razas.update((list) =>
        list.map((r) => (r.id === id ? { ...r, nombre: n, descripcion: d } : r)),
      );
    }
    return ok();
  }

  /** La clave foránea `mascota.raza_id` impide borrar una raza que tenga mascotas. */
  eliminar(id: number): Result {
    if (this.mascotas.usaRaza(id)) {
      return fail('No se puede eliminar la raza porque hay mascotas registradas con ella.');
    }
    this.razas.update((list) => list.filter((r) => r.id !== id));
    return ok();
  }
}
