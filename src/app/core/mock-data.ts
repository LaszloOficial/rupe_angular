import { Breed, Pet, Report } from './models';

// Datos ficticios del prototipo. Cuando exista backend, los servicios los reemplazan por llamadas HTTP.
export const INITIAL_PETS: Pet[] = [
  { id: 1, name: 'Max', breed: 'Labrador', color: 'Dorado', status: 'Extraviado' },
  { id: 2, name: 'Luna', breed: 'French Poodle', color: 'Blanco', status: 'En casa' },
];

export const INITIAL_REPORTS: Report[] = [
  {
    id: 'RU-001',
    petId: 1,
    pet: 'Max',
    place: 'Coyoacán',
    date: '2026-11-15',
    status: 'Activo',
    user: 'tutor',
    sightings: [],
  },
  {
    id: 'RU-002',
    petId: 2,
    pet: 'Luna',
    place: 'Benito Juárez',
    date: '2026-11-17',
    status: 'Activo',
    user: 'tutor',
    sightings: [],
  },
  {
    id: 'RU-003',
    petId: 2,
    pet: 'Luna',
    place: 'Iztapalapa',
    date: '2026-11-18',
    status: 'Resuelto',
    user: 'tutor',
    sightings: [],
  },
];

export const INITIAL_BREEDS: Breed[] = [
  { id: 1, name: 'Labrador', description: 'Perro de tamaño grande' },
  { id: 2, name: 'Chihuahua', description: 'Perro de tamaño pequeño' },
  { id: 3, name: 'French Poodle', description: 'Perro de compañía' },
  { id: 4, name: 'Pastor Alemán', description: 'Perro de trabajo' },
];

export const DEMO_USERS = [
  { name: 'Ana López', email: 'ana@email.com', role: 'Tutor', status: 'Activo' },
  { name: 'Carlos Pérez', email: 'carlos@email.com', role: 'Avistador', status: 'Activo' },
  { name: 'María García', email: 'maria@email.com', role: 'Administrador', status: 'Activo' },
];
