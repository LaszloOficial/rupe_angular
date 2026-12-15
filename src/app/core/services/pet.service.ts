import { Injectable, signal } from '@angular/core';
import { INITIAL_PETS } from '../mock-data';
import { Pet, Report } from '../models';

export interface NewPet {
  name: string;
  breed: string;
  color: string;
  photo: string;
}

@Injectable({ providedIn: 'root' })
export class PetService {
  readonly pets = signal<Pet[]>(INITIAL_PETS);

  byId(id: number): Pet | undefined {
    return this.pets().find((p) => p.id === id);
  }

  findForReport(report: Report): Pet | undefined {
    return (
      this.pets().find((p) => p.id === report.petId) ??
      this.pets().find((p) => p.name.toLowerCase() === report.pet.toLowerCase())
    );
  }

  add(data: NewPet): Pet {
    const pet: Pet = {
      id: Date.now(),
      name: data.name.trim() || 'Nueva mascota',
      breed: data.breed || 'Sin especificar',
      color: data.color.trim() || 'Sin especificar',
      status: 'En casa',
      photo: data.photo,
    };
    this.pets.update((list) => [...list, pet]);
    return pet;
  }
}
