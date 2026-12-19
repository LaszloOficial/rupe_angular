import { Injectable } from '@angular/core';
import { formatearDireccion } from '../geocoding';
import { Punto } from '../models';

// Servidor público de Nominatim (OpenStreetMap). Su política limita el uso a 1 petición por segundo y es para
// uso ligero; para producción conviene un proveedor propio o de pago (cambiar NOMINATIM_URL).
const NOMINATIM_URL = 'https://nominatim.openstreetmap.org/reverse';
const INTERVALO_MS = 1100;
const TIEMPO_MAXIMO_MS = 8000;

/** Geocodificación inversa: dirección aproximada de un punto del mapa. */
@Injectable({ providedIn: 'root' })
export class GeocodingService {
  private readonly cache = new Map<string, string | null>();
  private cola: Promise<unknown> = Promise.resolve();
  private ultimaPeticion = 0;

  /**
   * Devuelve la dirección aproximada del punto, o null si no hay datos para él.
   * Rechaza si falla la red o si se cancela con `signal`. Las peticiones se hacen una a una,
   * separadas al menos 1 segundo, y las repetidas se responden desde la caché.
   */
  direccionDe(punto: Punto, signal?: AbortSignal): Promise<string | null> {
    const clave = `${punto.lat.toFixed(5)},${punto.lng.toFixed(5)}`;
    if (this.cache.has(clave)) return Promise.resolve(this.cache.get(clave) ?? null);
    const resultado = this.cola.then(() => this.consultar(punto, clave, signal));
    this.cola = resultado.catch(() => undefined);
    return resultado;
  }

  private async consultar(
    punto: Punto,
    clave: string,
    signal?: AbortSignal,
  ): Promise<string | null> {
    signal?.throwIfAborted();
    const espera = this.ultimaPeticion + INTERVALO_MS - Date.now();
    if (espera > 0) await new Promise((resolve) => setTimeout(resolve, espera));
    signal?.throwIfAborted(); // si el punto cambió mientras esperaba, ya no hace falta consultar
    this.ultimaPeticion = Date.now();

    const url = `${NOMINATIM_URL}?format=jsonv2&addressdetails=1&zoom=18&accept-language=es&lat=${punto.lat}&lon=${punto.lng}`;
    const limite = AbortSignal.timeout(TIEMPO_MAXIMO_MS);
    const respuesta = await fetch(url, {
      signal: signal ? AbortSignal.any([signal, limite]) : limite,
    });
    if (!respuesta.ok) throw new Error(`Nominatim respondió ${respuesta.status}`);

    const datos = (await respuesta.json()) as { address?: Record<string, string> };
    const direccion = formatearDireccion(datos.address);
    this.cache.set(clave, direccion);
    return direccion;
  }
}
