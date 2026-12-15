import { TestBed } from '@angular/core/testing';
import { BreedService } from './breed.service';

describe('BreedService', () => {
  let service: BreedService;
  beforeEach(() => (service = TestBed.inject(BreedService)));

  it('agrega, actualiza y elimina razas', () => {
    expect(service.save(null, ' Beagle ', ' Perro de caza ').ok).toBe(true);
    const beagle = service.breeds().find((b) => b.name === 'Beagle')!;
    expect(beagle.description).toBe('Perro de caza');

    expect(service.save(beagle.id, 'Beagle', 'Sabueso').ok).toBe(true);
    expect(service.breeds().find((b) => b.id === beagle.id)?.description).toBe('Sabueso');

    service.remove(beagle.id);
    expect(service.breeds().some((b) => b.id === beagle.id)).toBe(false);
  });

  it('impide nombres duplicados sin importar mayúsculas, pero permite conservar el propio', () => {
    expect(service.save(null, 'labrador', '')).toEqual({
      ok: false,
      error: 'Ya existe una raza con ese nombre.',
    });
    expect(service.save(1, 'LABRADOR', 'Grande').ok).toBe(true);
  });
});
