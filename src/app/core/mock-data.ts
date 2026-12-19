import { Mascota, Raza, Reporte, ReporteHistorial, Usuario } from './models';

// Datos ficticios del prototipo. Cuando exista backend, los servicios los reemplazan por llamadas HTTP.

/** Las razas son las del script SQL (INSERT INTO raza). */
export const INITIAL_RAZAS: Raza[] = [
  {
    id: 1,
    nombre: 'Akita Inu',
    descripcion:
      'Perro japonés muy leal, independiente, de constitución fuerte y carácter muy protector.',
  },
  {
    id: 2,
    nombre: 'Beagle',
    descripcion: 'Sabueso mediano, alegre y curioso, famoso por su gran olfato y alta energía.',
  },
  {
    id: 3,
    nombre: 'Border Collie',
    descripcion: 'El perro más inteligente; muy enérgico, ágil y excelente para el pastoreo.',
  },
  {
    id: 4,
    nombre: 'Boxer',
    descripcion: 'Perro atlético, musculoso y juguetón, muy protector y afectuoso con los niños.',
  },
  {
    id: 5,
    nombre: 'Bulldog Francés',
    descripcion: 'Perro pequeño con orejas de murciélago, muy juguetón, afectuoso y sociable.',
  },
  {
    id: 6,
    nombre: 'Bulldog Inglés',
    descripcion: 'Perro robusto y de rostro arrugado; es tranquilo, testarudo y muy cariñoso.',
  },
  {
    id: 7,
    nombre: 'Chihuahua',
    descripcion: 'El perro más pequeño del mundo; es alerta, longevo, vivaz y devoto a su dueño.',
  },
  {
    id: 8,
    nombre: 'Chow Chow',
    descripcion: 'Raza china con melena leonina y lengua azul; es independiente y gran guardián.',
  },
  {
    id: 9,
    nombre: 'Cocker Spaniel',
    descripcion: 'Perro mediano de orejas largas; es alegre, equilibrado y muy familiar.',
  },
  {
    id: 10,
    nombre: 'Dachshund',
    descripcion: 'Perro salchicha de cuerpo alargado y patas cortas; es valiente, astuto y audaz.',
  },
  {
    id: 11,
    nombre: 'Dálmata',
    descripcion: 'Perro grande y atlético, famoso por su pelaje moteado; es activo y muy enérgico.',
  },
  {
    id: 12,
    nombre: 'Doberman',
    descripcion: 'Perro elegante, musculoso e inteligente; un vigilante leal, alerta y protector.',
  },
  {
    id: 13,
    nombre: 'Golden Retriever',
    descripcion:
      'Perro dócil de pelaje dorado, altamente sociable e inteligente; ideal para terapia.',
  },
  {
    id: 14,
    nombre: 'Gran Danés',
    descripcion:
      'Gigante noble conocido como el Apolo de los perros; es muy tranquilo y afectuoso.',
  },
  {
    id: 15,
    nombre: 'Husky Siberiano',
    descripcion: 'Perro nórdico de trineo similar al lobo; tiene ojos expresivos y mucha energía.',
  },
  {
    id: 16,
    nombre: 'Jack Russell Terrier',
    descripcion: 'Perro pequeño de tenacidad inquebrantable, desborda energía y es muy curioso.',
  },
  {
    id: 17,
    nombre: 'Labrador Retriever',
    descripcion: 'Raza muy popular, inteligente y amigable; excelente para guía, agua y compañía.',
  },
  {
    id: 18,
    nombre: 'Maltés',
    descripcion: 'Perro faldero pequeño de pelo blanco largo; es alegre, refinado y muy cariñoso.',
  },
  {
    id: 19,
    nombre: 'Pastor Alemán',
    descripcion:
      'Perro muy polivalente, inteligente y leal; excelente para guiar, rescatar y trabajar.',
  },
  {
    id: 20,
    nombre: 'Pastor Australiano',
    descripcion: 'Perro de pastoreo muy inteligente, con ojos llamativos y gran deseo de trabajar.',
  },
  {
    id: 21,
    nombre: 'Pitbull Terrier Americano',
    descripcion: 'Perro atlético, fuerte y leal; muy afectuoso con humanos si se sociabiliza bien.',
  },
  {
    id: 22,
    nombre: 'Pomerania',
    descripcion: 'Perro miniatura de aspecto esponjoso; es vivaz, audaz y aprende trucos rápido.',
  },
  {
    id: 23,
    nombre: 'Poodle',
    descripcion:
      'Raza de pelo rizado en varios tamaños; destaca por su gran inteligencia y agilidad.',
  },
  {
    id: 24,
    nombre: 'Pug',
    descripcion: 'Perro pequeño de cara chata y cola rizada; es cómico, dócil y ama la comodidad.',
  },
  {
    id: 25,
    nombre: 'Rottweiler',
    descripcion:
      'Perro fuerte y robusto con instinto protector; es serio pero muy leal a su familia.',
  },
  {
    id: 26,
    nombre: 'San Bernardo',
    descripcion: 'Perro gigante de los Alpes; es un perro bonachón, paciente y cuidador de niños.',
  },
  {
    id: 27,
    nombre: 'Schnauzer',
    descripcion:
      'Perro con barba y cejas pobladas; es muy alerta, inteligente y excelente vigilante.',
  },
  {
    id: 28,
    nombre: 'Shih Tzu',
    descripcion: 'Perro pequeño tibetano de pelo largo; es dulce, cariñoso, sociable y juguetón.',
  },
  {
    id: 29,
    nombre: 'Yorkshire Terrier',
    descripcion:
      'Perro miniatura de pelo sedoso; tiene gran valentía, viveza y cuida su territorio.',
  },
];

export const INITIAL_USUARIOS: Usuario[] = [
  {
    id: 1,
    nombre: 'María',
    apellidoPaterno: 'García',
    apellidoMaterno: 'Soto',
    genero: 'Mujer',
    nombreUsuario: 'admin',
    fechaNacimiento: '1988-04-12',
    telefono: '55 5555 0001',
    email: 'maria@email.com',
    direccion: 'Av. Universidad 100, Coyoacán, CDMX',
    rol: 'Administrador',
    fechaCreacion: '2026-01-10T09:00',
    fechaModificacion: '2026-01-10T09:00',
  },
  {
    id: 2,
    nombre: 'Ana',
    apellidoPaterno: 'López',
    apellidoMaterno: null,
    genero: 'Mujer',
    nombreUsuario: 'tutor',
    fechaNacimiento: '1995-09-30',
    telefono: '55 5555 0002',
    email: 'ana@email.com',
    direccion: 'Calle Hidalgo 25, Benito Juárez, CDMX',
    rol: 'Tutor',
    fechaCreacion: '2026-02-03T12:30',
    fechaModificacion: '2026-02-03T12:30',
  },
  {
    id: 3,
    nombre: 'Carlos',
    apellidoPaterno: 'Pérez',
    apellidoMaterno: 'Ruiz',
    genero: 'Hombre',
    nombreUsuario: 'carlos',
    fechaNacimiento: '1990-01-18',
    telefono: '55 5555 0003',
    email: 'carlos@email.com',
    direccion: 'Calle Reforma 8, Iztapalapa, CDMX',
    rol: 'Tutor',
    fechaCreacion: '2026-03-15T16:45',
    fechaModificacion: '2026-03-15T16:45',
  },
];

/** Contraseñas de demostración por nombre de usuario (en la base real solo existe el hash). */
export const DEMO_PASSWORDS: Record<string, string> = { admin: 'admin', tutor: 'tutor' };

export const INITIAL_MASCOTAS: Mascota[] = [
  {
    id: 1,
    nombre: 'Max',
    sexo: 'Macho',
    fechaNacimiento: '2022-03-10',
    colorPrincipal: 'Dorado',
    colorSecundario: null,
    descripcion: 'Lleva collar azul con placa.',
    usuarioId: 2,
    razaId: 17,
    fotos: [],
  },
  {
    id: 2,
    nombre: 'Luna',
    sexo: 'Hembra',
    fechaNacimiento: '2021-08-22',
    colorPrincipal: 'Blanco',
    colorSecundario: null,
    descripcion: null,
    usuarioId: 2,
    razaId: 23,
    fotos: [],
  },
];

export const INITIAL_REPORTES: Reporte[] = [
  {
    id: 1,
    estado: 'Activo',
    fechaVistoUltimaVez: '2026-11-15T18:30',
    lugarVistoUltimaVez: { lat: 19.3467, lng: -99.1618 },
    direccionVistoUltimaVez: 'Av. Universidad 1000, Del Carmen, Coyoacán, C.P. 04100',
    recompensa: 500,
    mascotaId: 1,
    fechaCreacion: '2026-11-15T19:10',
    fechaModificacion: '2026-11-15T19:10',
    avistamientos: [],
  },
  {
    id: 2,
    estado: 'Activo',
    fechaVistoUltimaVez: '2026-11-17T09:15',
    lugarVistoUltimaVez: { lat: 19.3727, lng: -99.1587 },
    direccionVistoUltimaVez: 'Calle Xola 500, Narvarte Poniente, Benito Juárez, C.P. 03020',
    recompensa: null,
    mascotaId: 2,
    fechaCreacion: '2026-11-17T10:00',
    fechaModificacion: '2026-11-17T10:00',
    avistamientos: [],
  },
  {
    id: 3,
    estado: 'Resuelto',
    fechaVistoUltimaVez: '2026-11-18T20:00',
    lugarVistoUltimaVez: { lat: 19.3574, lng: -99.0671 },
    direccionVistoUltimaVez: 'Calzada Ermita Iztapalapa, Iztapalapa, C.P. 09000',
    recompensa: null,
    mascotaId: 2,
    fechaCreacion: '2026-11-18T20:05',
    fechaModificacion: '2026-11-20T12:00',
    avistamientos: [],
  },
];

export const INITIAL_HISTORIAL: ReporteHistorial[] = [
  {
    id: 1,
    reporteId: 1,
    tipoEvento: 'Creación',
    estadoAnterior: null,
    estadoNuevo: 'Activo',
    recompensaAnterior: null,
    recompensaNueva: 500,
    fechaEvento: '2026-11-15T19:10',
  },
  {
    id: 2,
    reporteId: 2,
    tipoEvento: 'Creación',
    estadoAnterior: null,
    estadoNuevo: 'Activo',
    recompensaAnterior: null,
    recompensaNueva: null,
    fechaEvento: '2026-11-17T10:00',
  },
  {
    id: 3,
    reporteId: 3,
    tipoEvento: 'Creación',
    estadoAnterior: null,
    estadoNuevo: 'Activo',
    recompensaAnterior: null,
    recompensaNueva: null,
    fechaEvento: '2026-11-18T20:05',
  },
  {
    id: 4,
    reporteId: 3,
    tipoEvento: 'Modificación',
    estadoAnterior: 'Activo',
    estadoNuevo: 'Resuelto',
    recompensaAnterior: null,
    recompensaNueva: null,
    fechaEvento: '2026-11-20T12:00',
  },
];
