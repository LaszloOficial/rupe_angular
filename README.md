# RUPE · Angular

Conversión del prototipo de Figma Sites (`RUPE_Figma.tsx`) a una aplicación Angular 22.3.3, con modelos y
formularios alineados con el esquema de la base de datos (`DDL and DML.sql`).
Por ahora **no hace llamadas a backend**: los datos son ficticios y viven en memoria
(se reinician al recargar la página).

## Cómo ejecutarla

```bash
npm install
npm start          # http://localhost:4200
npm test           # pruebas con Vitest
npm run build      # build de producción en dist/
```

Cuentas de demostración: `tutor / tutor` (Tutor) y `admin / admin` (Administrador). El rol se deduce de la cuenta.

## Modelo de datos

`src/app/core/models.ts` refleja las tablas de la base de datos (columnas en camelCase):

| Tabla               | Modelo             | Notas                                                                                                                       |
| ------------------- | ------------------ | --------------------------------------------------------------------------------------------------------------------------- |
| `raza`              | `Raza`             | Catálogo con las 29 razas del script. Nombre ≤ 25 y descripción ≤ 100, ambos únicos (sin distinguir mayúsculas ni acentos). |
| `usuario`           | `Usuario`          | Sin contraseña en el cliente. Roles: Tutor y Administrador.                                                                 |
| `mascota`           | `Mascota`          | Sexo, nacimiento, color principal/secundario, descripción, raza y fotos.                                                    |
| `reporte`           | `Reporte`          | Fecha y hora, lugar como punto (lat/lng) y recompensa opcional. El folio `RU-001` es el id con formato.                     |
| `avistamiento`      | `Avistamiento`     | Lugar como punto; los datos de contacto son opcionales.                                                                     |
| `foto`              | `Foto`             | Hasta 5 por mascota o avistamiento; JPEG, PNG, GIF o WebP de máx. 16 MB; sin imágenes repetidas.                            |
| `reporte_historial` | `ReporteHistorial` | El servicio imita el trigger: registra la creación y los cambios de estado.                                                 |

## Estructura

```
src/app/
├── core/
│   ├── models.ts            Tipos que reflejan las tablas
│   ├── mock-data.ts         Datos ficticios (razas tomadas del script SQL)
│   ├── map.ts               Teselas de OpenStreetMap y proyección de coordenadas
│   ├── utils.ts             Folios, fechas, puntos geográficos, lectura de imágenes
│   ├── guards/              guestOnlyGuard, roleGuard
│   └── services/            Auth, Usuario, Mascota, Raza, Reporte, Notification, StaticMap, ReportPrint
├── layout/                  Cabecera y estructura del panel (menú lateral)
├── shared/                  Modal, ficha de búsqueda, selector de ubicación en mapa, minimapa, campo de fotos, pop-ups…
└── features/
    ├── home/                Inicio público (mascotas extraviadas)
    ├── login/               Acceso
    ├── sighting/            Registrar avistamiento (público y dentro del panel)
    └── dashboard/           Panel, mascotas, reportes, usuarios, razas, estadísticas
```

## Mapas

La app **nunca muestra latitud ni longitud** (ni en pantalla, ni en la ficha, ni en el PDF, ni en el código QR): la ubicación se ve solo
como un punto en el mapa. Código de colores: **punto rojo = último lugar visto**, **puntos azules = avistamientos**.

- **Selector de ubicación** (`shared/location-field`): al crear un reporte (punto rojo) o un avistamiento (punto azul) se elige el
  lugar haciendo clic en el mapa (Leaflet). El punto se puede arrastrar. También se puede usar la ubicación del dispositivo o marcar el
  centro del mapa (alternativa para quien navega con teclado).
- **Avistamientos:** al elegir un reporte activo, el mapa del formulario muestra su último lugar visto (punto rojo fijo, con etiqueta)
  y encuadra el lugar del avistamiento (punto azul) junto con él.
- **Inicio** (`features/home`, `shared/reports-map`): un mapa con un punto rojo por cada reporte activo (su último lugar visto) y,
  debajo, un carrusel con esos mismos reportes ordenados por folio. Un clic en un punto rojo trae ese reporte al frente del
  carrusel, y al moverse por el carrusel (flechas, puntos, teclado, deslizar o clic en una tarjeta) el mapa resalta el punto del
  reporte que está al frente.
- **Minimapas** (`shared/mini-map`): la columna «Visto por última vez», las tarjetas del inicio y la ficha muestran el punto rojo y los
  puntos azules; el zoom se ajusta para que todos queden a la vista. Se generan como imagen componiendo teselas en un canvas
  (`StaticMapService`) y solo se cargan cuando están a la vista.
- **PDF**: incluye el mapa con sus puntos y leyenda, la foto principal grande, todas las demás fotografías y las de los avistamientos.
- Las teselas vienen de `tile.openstreetmap.org`, por lo que **los mapas necesitan conexión a internet** (sin ella, el minimapa muestra
  «Mapa no disponible»). La política de uso de OpenStreetMap limita el tráfico intensivo: para producción conviene un proveedor de teselas
  propio o de pago (basta cambiar `TILE_URL` en `core/map.ts`).

## Direcciones

Al elegir un punto en el mapa, la app obtiene una **dirección aproximada** (calle, número, colonia, alcaldía y C.P.) con
geocodificación inversa de Nominatim (OpenStreetMap) y la muestra en un campo que se puede corregir (por ejemplo, para agregar el
número, que OpenStreetMap suele no traer). La dirección se guarda con el reporte o el avistamiento y se ve en el inicio, la tabla de
reportes, la ficha, el PDF y el contenido del QR. Las coordenadas siguen sin mostrarse nunca.

- **Base de datos:** requiere dos columnas nuevas, opcionales (`VARCHAR(255) NULL`): `reporte.direccion_visto_ultima_vez` y
  `avistamiento.direccion_lugar`. La columna `avistamiento.direccion` se conserva como la dirección de contacto de quien reporta.
- **Servicio:** `core/services/geocoding.service.ts` hace las peticiones de una en una, con al menos 1 segundo de separación (límite del
  servidor público), con caché y cancelación si la persona elige otro punto. Si el servicio falla o no tiene datos, el formulario sigue
  funcionando y la dirección se escribe a mano. El servidor público es para uso ligero: para producción conviene un proveedor propio o de
  pago (cambiar `NOMINATIM_URL`; el formato de respuesta se adapta en `core/geocoding.ts`).
- Las coordenadas del punto se envían a ese servicio, y se necesita conexión a internet.

## Rutas

| Ruta                                                                  | Acceso                                  |
| --------------------------------------------------------------------- | --------------------------------------- |
| `/` · `/acceder` · `/avistamiento`                                    | Público (con sesión redirigen al panel) |
| `/panel/principal` · `/panel/reportes` · `/panel/avistamiento`        | Tutor y Administrador                   |
| `/panel/mascotas` · `/panel/mascotas/nueva` · `/panel/reportes/nuevo` | Tutor                                   |
| `/panel/usuarios` · `/panel/razas` · `/panel/estadisticas`            | Administrador                           |

## Cuando llegue el backend

Todo el estado y las reglas de negocio están en `core/services/`; los componentes solo los consumen
mediante signals. Para conectar la API, reemplaza el contenido de esos servicios por llamadas a
`HttpClient` (agregando `provideHttpClient()` en `app.config.ts`) y elimina `mock-data.ts`.
El login demo de `AuthService` debe sustituirse por autenticación real, y las fotos pasarán de URL `data:`
a las URL que sirva la API.
