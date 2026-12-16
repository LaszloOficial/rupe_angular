import { Injectable, signal } from '@angular/core';
import { INITIAL_MASCOTAS } from '../mock-data';
import { Mascota } from '../models';
import { nextId } from '../utils';

export type NuevaMascota = Omit<Mascota, 'id' | 'usuarioId'>;

@Injectable({ providedIn: 'root' })
export class MascotaService {
  readonly mascotas = signal<Mascota[]>(INITIAL_MASCOTAS);

  byId(id: number): Mascota | undefined {
    return this.mascotas().find((m) => m.id === id);
  }

  deUsuario(usuarioId: number): Mascota[] {
    return this.mascotas().filter((m) => m.usuarioId === usuarioId);
  }

  usaRaza(razaId: number): boolean {
    return this.mascotas().some((m) => m.razaId === razaId);
  }

  agregar(data: NuevaMascota, usuarioId: number): Mascota {
    const mascota: Mascota = {
      ...data,
      id: nextId(this.mascotas()),
      usuarioId,
      nombre: data.nombre.trim(),
      colorPrincipal: data.colorPrincipal.trim(),
      colorSecundario: data.colorSecundario?.trim() || null,
      descripcion: data.descripcion?.trim() || null,
    };
    this.mascotas.update((list) => [...list, mascota]);
    return mascota;
  }
}
