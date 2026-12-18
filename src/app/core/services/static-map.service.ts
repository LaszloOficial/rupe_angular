import { Injectable } from '@angular/core';
import {
  COLOR_AVISTAMIENTO,
  COLOR_ULTIMO,
  MAP_ATTRIBUTION,
  Marcador,
  TILE_SIZE,
  TILE_URL,
  TipoPunto,
  fitView,
  worldPixel,
} from '../map';

export interface StaticMapOptions {
  width: number;
  height: number;
  /** Zoom máximo; se reduce si hace falta para que quepan todos los puntos. */
  maxZoom?: number;
  /** Dibuja los puntos sobre la imagen (por defecto sí). Con false, quien la use los superpone con las posiciones devueltas. */
  dots?: boolean;
}

export interface StaticMapResult {
  /** Imagen PNG como URL data:. */
  url: string;
  /** Posición de cada punto en píxeles CSS, relativa a la esquina superior izquierda de la imagen. */
  dots: { x: number; y: number; tipo: TipoPunto }[];
}

/** Genera la imagen de un mapa componiendo teselas en un canvas (sirve para minimapas y para el PDF). */
@Injectable({ providedIn: 'root' })
export class StaticMapService {
  private readonly cache = new Map<string, Promise<StaticMapResult>>();

  /** Rechaza si no hay canvas o no se pudo cargar ninguna tesela. */
  render(marcadores: Marcador[], options: StaticMapOptions): Promise<StaticMapResult> {
    const { width, height, maxZoom = 15, dots = true } = options;
    const key = [
      ...marcadores.map((m) => `${m.tipo}:${m.punto.lat.toFixed(6)},${m.punto.lng.toFixed(6)}`),
      `${width}x${height}`,
      maxZoom,
      dots,
    ].join('|');
    let result = this.cache.get(key);
    if (!result) {
      result = this.draw(marcadores, { width, height, maxZoom, dots });
      result.catch(() => this.cache.delete(key)); // los fallos no se guardan para poder reintentar
      this.cache.set(key, result);
    }
    return result;
  }

  private async draw(
    marcadores: Marcador[],
    { width, height, maxZoom, dots }: Required<StaticMapOptions>,
  ): Promise<StaticMapResult> {
    if (!marcadores.length) throw new Error('No hay puntos para mostrar');
    // Se dibuja al doble de resolución, con teselas de un nivel más, para que se vea nítido.
    const scale = 2;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas no disponible');
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const view = fitView(
      marcadores.map((m) => m.punto),
      width,
      height,
      maxZoom,
    );
    const z = view.zoom + 1;
    const center = worldPixel(view.center, z);
    const left = center.x - canvas.width / 2;
    const top = center.y - canvas.height / 2;
    const tilesPerSide = 2 ** z;

    const loads: Promise<boolean>[] = [];
    for (
      let ty = Math.floor(top / TILE_SIZE);
      ty <= Math.floor((top + canvas.height) / TILE_SIZE);
      ty++
    ) {
      if (ty < 0 || ty >= tilesPerSide) continue;
      for (
        let tx = Math.floor(left / TILE_SIZE);
        tx <= Math.floor((left + canvas.width) / TILE_SIZE);
        tx++
      ) {
        const x = ((tx % tilesPerSide) + tilesPerSide) % tilesPerSide;
        const url = TILE_URL.replace('{z}', String(z))
          .replace('{x}', String(x))
          .replace('{y}', String(ty));
        loads.push(
          this.loadTile(url).then(
            (img) => {
              ctx.drawImage(img, tx * TILE_SIZE - left, ty * TILE_SIZE - top);
              return true;
            },
            () => false,
          ),
        );
      }
    }
    if (!(await Promise.all(loads)).some(Boolean))
      throw new Error('No se pudieron cargar las teselas del mapa');

    const positions = marcadores.map((m) => {
      const p = worldPixel(m.punto, z);
      return { x: p.x - left, y: p.y - top, tipo: m.tipo };
    });
    if (dots) positions.forEach((p) => this.drawDot(ctx, p.x, p.y, p.tipo, scale));
    this.drawAttribution(ctx, canvas.width, canvas.height, scale);

    return {
      url: canvas.toDataURL('image/png'),
      dots: positions.map((p) => ({ x: p.x / scale, y: p.y / scale, tipo: p.tipo })),
    };
  }

  private loadTile(url: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous'; // los servidores de OSM lo permiten; evita "manchar" el canvas
      const timer = setTimeout(() => reject(new Error('Tiempo de espera agotado')), 8000);
      img.onload = () => {
        clearTimeout(timer);
        resolve(img);
      };
      img.onerror = () => {
        clearTimeout(timer);
        reject(new Error('No se pudo cargar la tesela'));
      };
      img.src = url;
    });
  }

  private drawDot(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    tipo: TipoPunto,
    scale: number,
  ): void {
    ctx.beginPath();
    ctx.arc(x, y, (tipo === 'ultimo' ? 8 : 7) * scale, 0, 2 * Math.PI);
    ctx.fillStyle = tipo === 'ultimo' ? COLOR_ULTIMO : COLOR_AVISTAMIENTO;
    ctx.fill();
    ctx.lineWidth = 2.5 * scale;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
  }

  private drawAttribution(
    ctx: CanvasRenderingContext2D,
    w: number,
    h: number,
    scale: number,
  ): void {
    ctx.font = `${9 * scale}px Arial, sans-serif`;
    const textWidth = ctx.measureText(MAP_ATTRIBUTION).width;
    const pad = 3 * scale;
    ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
    ctx.fillRect(
      w - textWidth - pad * 2,
      h - 9 * scale - pad * 1.6,
      textWidth + pad * 2,
      9 * scale + pad * 1.6,
    );
    ctx.fillStyle = '#333333';
    ctx.textBaseline = 'bottom';
    ctx.fillText(MAP_ATTRIBUTION, w - textWidth - pad, h - pad * 0.6);
  }
}
