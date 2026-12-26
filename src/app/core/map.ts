import { Punto, Reporte } from './models';

// Mapas base de OpenStreetMap. Para producción con mucho tráfico conviene un proveedor de teselas propio
// (política de uso: https://operations.osmfoundation.org/policies/tiles/).
export const TILE_SIZE = 256;
export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const MAP_ATTRIBUTION = '© OpenStreetMap contributors';
export const MAP_ATTRIBUTION_HTML =
  '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';
export const MIN_ZOOM = 3;

/** Centro inicial de los mapas: Ciudad de México. */
export const CDMX: Punto = { lat: 19.4326, lng: -99.1332 };

/** Último lugar visto: punto rojo. Avistamientos: puntos azules. */
export const COLOR_ULTIMO = '#e5252a';
export const COLOR_AVISTAMIENTO = '#2f7df6';

export type TipoPunto = 'ultimo' | 'avistamiento';
export interface Marcador {
  punto: Punto;
  tipo: TipoPunto;
}

/** Marcadores de un reporte. El último lugar visto va al final para dibujarse encima de los avistamientos. */
export function marcadoresDe(reporte: Reporte): Marcador[] {
  return [
    ...reporte.avistamientos.map((a): Marcador => ({ punto: a.lugar, tipo: 'avistamiento' })),
    { punto: reporte.lugarVistoUltimaVez, tipo: 'ultimo' },
  ];
}

/** Posición en píxeles del punto dentro del mapa del mundo (proyección Web Mercator) a ese nivel de zoom. */
export function worldPixel(p: Punto, zoom: number): { x: number; y: number } {
  const size = TILE_SIZE * 2 ** zoom;
  const sin = Math.min(Math.max(Math.sin((p.lat * Math.PI) / 180), -0.9999), 0.9999);
  return {
    x: ((p.lng + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}

/** Operación inversa de `worldPixel`. */
export function pixelToPunto(x: number, y: number, zoom: number): Punto {
  const size = TILE_SIZE * 2 ** zoom;
  const n = Math.PI - (2 * Math.PI * y) / size;
  return { lat: (180 / Math.PI) * Math.atan(Math.sinh(n)), lng: (x / size) * 360 - 180 };
}

/**
 * Elige el zoom más cercano (hasta `maxZoom`) con el que caben todos los puntos en un mapa de
 * `width` × `height` píxeles, y el centro que los deja a todos a la vista.
 */
export function fitView(
  puntos: Punto[],
  width: number,
  height: number,
  maxZoom: number,
  padding = 24,
): { zoom: number; center: Punto } {
  for (let zoom = maxZoom; zoom >= MIN_ZOOM; zoom--) {
    const px = puntos.map((p) => worldPixel(p, zoom));
    const xs = px.map((p) => p.x);
    const ys = px.map((p) => p.y);
    const [minX, maxX, minY, maxY] = [
      Math.min(...xs),
      Math.max(...xs),
      Math.min(...ys),
      Math.max(...ys),
    ];
    if (
      zoom === MIN_ZOOM ||
      (maxX - minX <= width - 2 * padding && maxY - minY <= height - 2 * padding)
    ) {
      return { zoom, center: pixelToPunto((minX + maxX) / 2, (minY + maxY) / 2, zoom) };
    }
  }
  return { zoom: maxZoom, center: puntos[0] };
}

/**
 * Elemento de texto para etiquetas de Leaflet. Leaflet interpreta como HTML los textos que recibe, y las etiquetas incluyen
 * datos que escriben las personas (p. ej. el nombre de la mascota): con un elemento y `textContent` siempre se ven como texto.
 */
export function textoComoElemento(texto: string): HTMLElement {
  const elemento = document.createElement('span');
  elemento.textContent = texto;
  return elemento;
}
