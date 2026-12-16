import { TestBed } from '@angular/core/testing';
import { MascotaService } from './mascota.service';

describe('MascotaService', () => {
  let service: MascotaService;
  beforeEach(() => (service = TestBed.inject(MascotaService)));

  it('agrega mascotas al usuario, con id consecutivo y datos opcionales en null', () => {
    const m = service.agregar(
      {
        nombre: ' Toby ',
        sexo: 'Macho',
        fechaNacimiento: '2023-01-05',
        razaId: 2,
        colorPrincipal: ' Café ',
        colorSecundario: '  ',
        descripcion: '',
        fotos: [],
      },
      3,
    );
    expect(m).toMatchObject({
      id: 3,
      usuarioId: 3,
      nombre: 'Toby',
      colorPrincipal: 'Café',
      colorSecundario: null,
      descripcion: null,
    });
    expect(service.deUsuario(3)).toHaveLength(1);
    expect(service.deUsuario(2)).toHaveLength(2);
  });

  it('sabe si una raza está en uso', () => {
    expect(service.usaRaza(17)).toBe(true); // Max es Labrador Retriever
    expect(service.usaRaza(1)).toBe(false);
  });
});
