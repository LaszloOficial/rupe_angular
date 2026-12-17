import { Injectable } from '@angular/core';
import { MAP_ATTRIBUTION, TILE_SIZE, TILE_URL, worldPixel } from '../map';
import { Punto } from '../models';

export interface StaticMapOptions {
  width: number;
  height: number;
  zoom: number;
  /** Dibuja el marcador en el centro (por defecto sí). */
  pin?: boolean;
}

/** Genera una imagen PNG de un mapa componiendo teselas en un canvas (sirve para minimapas y para el PDF). */
@Injectable({ providedIn: 'root' })
export class StaticMapService {
  private readonly cache = new Map<string, Promise<string>>();

  /** Devuelve una URL data: con el mapa. Rechaza si no hay canvas o no se pudo cargar ninguna tesela. */
  render(punto: Punto, options: StaticMapOptions): Promise<string> {
    const { width, height, zoom, pin = true } = options;
    const key = `${punto.lat.toFixed(6)},${punto.lng.toFixed(6)},${zoom},${width}x${height},${pin}`;
    let result = this.cache.get(key);
    if (!result) {
      result = this.draw(punto, { width, height, zoom, pin });
      result.catch(() => this.cache.delete(key)); // los fallos no se guardan para poder reintentar
      this.cache.set(key, result);
    }
    return result;
  }

  private async draw(
    punto: Punto,
    { width, height, zoom, pin }: Required<StaticMapOptions>,
  ): Promise<string> {
    // Se dibuja al doble de resolución, con teselas de un nivel más, para que se vea nítido.
    const scale = 2;
    const z = zoom + 1;
    const canvas = document.createElement('canvas');
    canvas.width = width * scale;
    canvas.height = height * scale;
    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Canvas no disponible');
    ctx.fillStyle = '#e5e7eb';
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    const center = worldPixel(punto, z);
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

    if (pin) this.drawPin(ctx, canvas.width / 2, canvas.height / 2, scale);
    this.drawAttribution(ctx, canvas.width, canvas.height, scale);
    return canvas.toDataURL('image/png');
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

  /** Marcador en forma de gota con la punta en (x, y). */
  private drawPin(ctx: CanvasRenderingContext2D, x: number, y: number, scale: number): void {
    const r = 8 * scale;
    const headY = y - 2.3 * r;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x - r * 0.87, headY + r * 0.5);
    ctx.arc(x, headY, r, (5 * Math.PI) / 6, Math.PI / 6, false);
    ctx.closePath();
    ctx.fillStyle = '#f29b38';
    ctx.fill();
    ctx.lineWidth = 2 * scale;
    ctx.strokeStyle = '#ffffff';
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(x, headY, r * 0.4, 0, 2 * Math.PI);
    ctx.fillStyle = '#1d1303';
    ctx.fill();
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
