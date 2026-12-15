import { Role } from './models';

export interface MenuItem {
  label: string;
  path: string;
}

export const MENUS: Record<Role, MenuItem[]> = {
  Tutor: [
    { label: 'Panel principal', path: '/panel/principal' },
    { label: 'Mis mascotas', path: '/panel/mascotas' },
    { label: 'Mis reportes', path: '/panel/reportes' },
    { label: 'Registrar mascota', path: '/panel/mascotas/nueva' },
    { label: 'Crear reporte', path: '/panel/reportes/nuevo' },
  ],
  Administrador: [
    { label: 'Panel principal', path: '/panel/principal' },
    { label: 'Usuarios', path: '/panel/usuarios' },
    { label: 'Catálogo de razas', path: '/panel/razas' },
    { label: 'Reportes', path: '/panel/reportes' },
    { label: 'Estadísticas', path: '/panel/estadisticas' },
  ],
};
