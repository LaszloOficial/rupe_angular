import { Routes } from '@angular/router';
import { guestOnlyGuard, roleGuard } from './core/guards/guards';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    title: 'RUPE · Inicio',
    canActivate: [guestOnlyGuard],
    loadComponent: () => import('./features/home/home.component').then((m) => m.HomeComponent),
  },
  {
    path: 'acceder',
    title: 'RUPE · Acceder',
    canActivate: [guestOnlyGuard],
    loadComponent: () => import('./features/login/login.component').then((m) => m.LoginComponent),
  },
  {
    path: 'avistamiento',
    title: 'RUPE · Registrar avistamiento',
    canActivate: [guestOnlyGuard],
    data: { redirectTo: '/panel/avistamiento' },
    loadComponent: () =>
      import('./features/sighting/sighting-page.component').then((m) => m.SightingPageComponent),
  },
  {
    path: 'panel',
    canActivate: [roleGuard('Tutor', 'Administrador')],
    loadComponent: () =>
      import('./layout/dashboard-layout.component').then((m) => m.DashboardLayoutComponent),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'principal' },
      {
        path: 'principal',
        title: 'RUPE · Panel principal',
        loadComponent: () =>
          import('./features/dashboard/panel.component').then((m) => m.PanelComponent),
      },
      {
        path: 'mascotas',
        title: 'RUPE · Mis mascotas',
        canActivate: [roleGuard('Tutor')],
        loadComponent: () =>
          import('./features/dashboard/pets-list.component').then((m) => m.PetsListComponent),
      },
      {
        path: 'mascotas/nueva',
        title: 'RUPE · Registrar mascota',
        canActivate: [roleGuard('Tutor')],
        loadComponent: () =>
          import('./features/dashboard/pet-form.component').then((m) => m.PetFormComponent),
      },
      {
        path: 'reportes',
        title: 'RUPE · Reportes',
        loadComponent: () =>
          import('./features/dashboard/reports-list.component').then((m) => m.ReportsListComponent),
      },
      {
        path: 'reportes/nuevo',
        title: 'RUPE · Crear reporte',
        canActivate: [roleGuard('Tutor')],
        loadComponent: () =>
          import('./features/dashboard/report-form.component').then((m) => m.ReportFormComponent),
      },
      {
        path: 'avistamiento',
        title: 'RUPE · Registrar avistamiento',
        loadComponent: () =>
          import('./features/sighting/sighting-page.component').then(
            (m) => m.SightingPageComponent,
          ),
      },
      {
        path: 'usuarios',
        title: 'RUPE · Usuarios',
        canActivate: [roleGuard('Administrador')],
        loadComponent: () =>
          import('./features/dashboard/users.component').then((m) => m.UsersComponent),
      },
      {
        path: 'razas',
        title: 'RUPE · Catálogo de razas',
        canActivate: [roleGuard('Administrador')],
        loadComponent: () =>
          import('./features/dashboard/breeds.component').then((m) => m.BreedsComponent),
      },
      {
        path: 'estadisticas',
        title: 'RUPE · Estadísticas',
        canActivate: [roleGuard('Administrador')],
        loadComponent: () =>
          import('./features/dashboard/stats.component').then((m) => m.StatsComponent),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
