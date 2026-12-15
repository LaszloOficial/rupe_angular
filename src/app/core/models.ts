export type Role = 'Tutor' | 'Administrador';
export type ReportStatus = 'Activo' | 'Resuelto' | 'Cancelado';

export interface Pet {
  id: number;
  name: string;
  breed: string;
  color: string;
  status: string;
  photo?: string;
}

export interface Sighting {
  id: number;
  date: string;
  place: string;
  reporter: string;
  phone: string;
  email: string;
  notes: string;
  photo?: string;
}

export type NewSighting = Omit<Sighting, 'id'>;

export interface Report {
  id: string;
  petId?: number;
  pet: string;
  place: string;
  date: string;
  status: ReportStatus;
  user: string;
  sightings: Sighting[];
}

export interface Breed {
  id: number;
  name: string;
  description: string;
}

/** Resultado de una operación que puede fallar con un mensaje para la persona usuaria. */
export type Result<T = undefined> = { ok: true; value: T } | { ok: false; error: string };
export const ok = <T = undefined>(value?: T): Result<T> => ({ ok: true, value: value as T });
export const fail = (error: string): Result<never> => ({ ok: false, error });
