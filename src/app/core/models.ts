// Modelos que reflejan las tablas de la base de datos (columnas en camelCase).
// Las contraseñas nunca llegan al cliente, por eso `Usuario` no las incluye.

export type Rol = 'Tutor' | 'Administrador';
export type Genero = 'Prefiero no contestar' | 'Hombre' | 'Mujer' | 'No binarie' | 'Otro';
export type Sexo = 'Macho' | 'Hembra';
export type EstadoReporte = 'Activo' | 'Resuelto' | 'Cancelado';
export type TipoEvento = 'Creación' | 'Modificación';
export type MimeType = 'image/jpeg' | 'image/png' | 'image/gif' | 'image/webp';

export const SEXOS: Sexo[] = ['Macho', 'Hembra'];

/** Punto geográfico (POINT SRID 4326): latitud y longitud en grados. */
export interface Punto {
  lat: number;
  lng: number;
}

/** Lo que elige la persona en el selector de mapa: el punto y la dirección aproximada que se obtuvo de él. */
export interface Ubicacion {
  punto: Punto;
  direccion: string | null;
}

/** Tabla `raza`. */
export interface Raza {
  id: number;
  nombre: string; // máx. 25, único
  descripcion: string; // máx. 100, obligatoria y única
}

/** Tabla `usuario`. Fechas: `fechaNacimiento` yyyy-MM-dd; el resto yyyy-MM-ddTHH:mm. */
export interface Usuario {
  id: number;
  nombre: string;
  apellidoPaterno: string;
  apellidoMaterno: string | null;
  genero: Genero;
  nombreUsuario: string;
  fechaNacimiento: string;
  telefono: string;
  email: string;
  direccion: string;
  rol: Rol;
  fechaCreacion: string;
  fechaModificacion: string;
}

/** Tabla `foto`. `src` es una URL data: mientras no haya backend; luego será la URL de la imagen. */
export interface Foto {
  id: number;
  mimeType: MimeType;
  src: string;
}

/** Tabla `mascota` (con sus fotos). */
export interface Mascota {
  id: number;
  nombre: string; // máx. 30
  sexo: Sexo;
  fechaNacimiento: string;
  colorPrincipal: string; // máx. 30
  colorSecundario: string | null; // máx. 30
  descripcion: string | null; // máx. 500
  usuarioId: number;
  razaId: number;
  fotos: Foto[];
}

/** Tabla `avistamiento` (con sus fotos). Los datos de contacto son opcionales. */
export interface Avistamiento {
  id: number;
  fecha: string;
  lugar: Punto;
  direccionLugar: string | null; // dirección aproximada del lugar (columna nueva `direccion_lugar`, máx. 255)
  nombre: string | null;
  apellidoPaterno: string | null;
  apellidoMaterno: string | null;
  telefono: string | null;
  email: string | null;
  direccion: string | null;
  observaciones: string | null; // máx. 500
  reporteId: number;
  fechaCreacion: string;
  fotos: Foto[];
}

export type NuevoAvistamiento = Omit<Avistamiento, 'id' | 'reporteId' | 'fechaCreacion'>;

/** Tabla `reporte` (con sus avistamientos). El folio «RU-001» es el id con formato. */
export interface Reporte {
  id: number;
  estado: EstadoReporte;
  fechaVistoUltimaVez: string;
  lugarVistoUltimaVez: Punto;
  direccionVistoUltimaVez: string | null; // dirección aproximada (columna nueva `direccion_visto_ultima_vez`, máx. 255)
  recompensa: number | null;
  mascotaId: number;
  fechaCreacion: string;
  fechaModificacion: string;
  avistamientos: Avistamiento[];
}

/** Tabla `reporte_historial` (la llena un trigger en la base de datos). */
export interface ReporteHistorial {
  id: number;
  reporteId: number;
  tipoEvento: TipoEvento;
  estadoAnterior: EstadoReporte | null;
  estadoNuevo: EstadoReporte;
  recompensaAnterior: number | null;
  recompensaNueva: number | null;
  fechaEvento: string;
}

/** Resultado de una operación que puede fallar con un mensaje para la persona usuaria. */
export type Result<T = undefined> = { ok: true; value: T } | { ok: false; error: string };
export const ok = <T = undefined>(value?: T): Result<T> => ({ ok: true, value: value as T });
export const fail = (error: string): Result<never> => ({ ok: false, error });
