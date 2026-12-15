# RUPE · Angular

Conversión del prototipo de Figma Sites (`RUPE_Figma.tsx`) a una aplicación Angular 22.3.3.
Por ahora **no hace llamadas a backend**: los datos son ficticios y viven en memoria
(se reinician al recargar la página).

## Cómo ejecutarla

```bash
npm install
npm start          # http://localhost:4200
npm test           # pruebas con Vitest
npm run build      # build de producción en dist/
```

Credenciales de demostración: `tutor / tutor` y `admin / admin`.

## Estructura

```
src/app/
├── core/
│   ├── models.ts            Tipos (Pet, Report, Sighting, Breed…)
│   ├── mock-data.ts         Datos ficticios del prototipo
│   ├── menus.ts             Menú lateral por rol
│   ├── guards/              guestOnlyGuard, roleGuard
│   └── services/            Auth, Pet, Report, Breed, Notification, ReportPrint
├── layout/                  Cabecera y estructura del panel (menú lateral)
├── shared/                  Componentes reutilizables (modal, ficha, campo de imagen…)
└── features/
    ├── home/                Inicio público (mascotas extraviadas)
    ├── login/               Acceso
    ├── sighting/            Registrar avistamiento (público y dentro del panel)
    └── dashboard/           Panel, mascotas, reportes, usuarios, razas, estadísticas
```

## Rutas

| Ruta                                                                  | Acceso                                  |
| --------------------------------------------------------------------- | --------------------------------------- |
| `/` · `/acceder` · `/avistamiento`                                    | Público (con sesión redirigen al panel) |
| `/panel/principal` · `/panel/reportes` · `/panel/avistamiento`        | Tutor y Administrador                   |
| `/panel/mascotas` · `/panel/mascotas/nueva` · `/panel/reportes/nuevo` | Tutor                                   |
| `/panel/usuarios` · `/panel/razas` · `/panel/estadisticas`            | Administrador                           |

## Cuando llegue el backend

Todo el estado y las reglas de negocio están en `core/services/`; los componentes solo los consumen
mediante signals. Para conectar la API basta con reemplazar el contenido de esos servicios por
llamadas a `HttpClient` (agregando `provideHttpClient()` en `app.config.ts`) y quitar `mock-data.ts`.
El login demo de `AuthService` debe sustituirse por autenticación real.
