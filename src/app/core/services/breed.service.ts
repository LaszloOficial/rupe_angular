import { Injectable, signal } from '@angular/core';
import { INITIAL_BREEDS } from '../mock-data';
import { Breed, Result, fail, ok } from '../models';

@Injectable({ providedIn: 'root' })
export class BreedService {
  readonly breeds = signal<Breed[]>(INITIAL_BREEDS);

  /** Crea la raza (id = null) o actualiza la existente. */
  save(id: number | null, name: string, description: string): Result {
    const clean = name.trim();
    if (!clean) return fail('Escribe el nombre de la raza.');
    if (this.breeds().some((b) => b.name.toLowerCase() === clean.toLowerCase() && b.id !== id)) {
      return fail('Ya existe una raza con ese nombre.');
    }
    const desc = description.trim();
    if (id === null) {
      this.breeds.update((list) => [...list, { id: Date.now(), name: clean, description: desc }]);
    } else {
      this.breeds.update((list) =>
        list.map((b) => (b.id === id ? { ...b, name: clean, description: desc } : b)),
      );
    }
    return ok();
  }

  remove(id: number): void {
    this.breeds.update((list) => list.filter((b) => b.id !== id));
  }
}
