import { Punto } from './models';

// Mapas base de OpenStreetMap. Para producción con mucho tráfico conviene un proveedor de teselas propio
// (política de uso: https://operations.osmfoundation.org/policies/tiles/).
export const TILE_SIZE = 256;
export const TILE_URL = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
export const MAP_ATTRIBUTION = '© OpenStreetMap contributors';
export const MAP_ATTRIBUTION_HTML =
  '© <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noopener">OpenStreetMap</a> contributors';

/** Centro inicial de los mapas: Ciudad de México. */
export const CDMX: Punto = { lat: 19.4326, lng: -99.1332 };

/** Posición en píxeles del punto dentro del mapa del mundo (proyección Web Mercator) a ese nivel de zoom. */
export function worldPixel(p: Punto, zoom: number): { x: number; y: number } {
  const size = TILE_SIZE * 2 ** zoom;
  const sin = Math.min(Math.max(Math.sin((p.lat * Math.PI) / 180), -0.9999), 0.9999);
  return {
    x: ((p.lng + 180) / 360) * size,
    y: (0.5 - Math.log((1 + sin) / (1 - sin)) / (4 * Math.PI)) * size,
  };
}
