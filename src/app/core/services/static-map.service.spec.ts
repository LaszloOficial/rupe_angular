import { TestBed } from '@angular/core/testing';
import { StaticMapService } from './static-map.service';

const punto = { lat: 19.4326, lng: -99.1332 };

/** Lienzo falso: jsdom no implementa canvas. Registra lo que se dibuja. */
function fakeCanvas() {
  const calls: string[] = [];
  const ctx = new Proxy({} as Record<string, unknown>, {
    get: (target, key: string) => {
      if (key === 'measureText') return () => ({ width: 120 });
      return key in target
        ? target[key]
        : (...args: unknown[]) => calls.push(`${key}(${args.length})`);
    },
    set: (target, key: string, value) => ((target[key] = value), true),
  });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    ctx as unknown as CanvasRenderingContext2D,
  );
  vi.spyOn(HTMLCanvasElement.prototype, 'toDataURL').mockReturnValue('data:image/png;base64,MAPA');
  return calls;
}

/** Imagen falsa que "carga" (o falla) al asignarle src. */
function fakeImages(fail = false) {
  const urls: string[] = [];
  vi.stubGlobal(
    'Image',
    class {
      crossOrigin = '';
      onload?: () => void;
      onerror?: () => void;
      set src(url: string) {
        urls.push(url);
        queueMicrotask(() => (fail ? this.onerror?.() : this.onload?.()));
      }
    },
  );
  return urls;
}

describe('StaticMapService', () => {
  let service: StaticMapService;
  beforeEach(() => (service = TestBed.inject(StaticMapService)));
  afterEach(() => {
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it('compone las teselas de OpenStreetMap, dibuja marcador y atribución y devuelve un PNG', async () => {
    const calls = fakeCanvas();
    const urls = fakeImages();
    const result = await service.render(punto, { width: 160, height: 110, zoom: 15 });

    expect(result).toBe('data:image/png;base64,MAPA');
    expect(urls.length).toBeGreaterThan(0);
    expect(urls.every((u) => u.startsWith('https://tile.openstreetmap.org/16/'))).toBe(true); // zoom + 1 (doble resolución)
    expect(calls.filter((c) => c.startsWith('drawImage'))).toHaveLength(urls.length);
    expect(calls).toContain('fillText(3)'); // atribución
    expect(calls).toContain('arc(6)'); // marcador
  });

  it('sin marcador (para superponerlo con CSS) no dibuja el pin', async () => {
    const calls = fakeCanvas();
    fakeImages();
    await service.render(punto, { width: 160, height: 110, zoom: 15, pin: false });
    expect(calls).not.toContain('arc(6)');
  });

  it('reutiliza el resultado de un mapa ya generado', async () => {
    fakeCanvas();
    const urls = fakeImages();
    await service.render(punto, { width: 100, height: 80, zoom: 14 });
    const cargadas = urls.length;
    await service.render(punto, { width: 100, height: 80, zoom: 14 });
    expect(urls.length).toBe(cargadas);
  });

  it('rechaza si no se puede cargar ninguna tesela, y permite reintentar', async () => {
    fakeCanvas();
    fakeImages(true);
    await expect(service.render(punto, { width: 100, height: 80, zoom: 13 })).rejects.toThrow();

    fakeImages(false);
    await expect(service.render(punto, { width: 100, height: 80, zoom: 13 })).resolves.toContain(
      'data:image/png',
    );
  });

  it('rechaza si el navegador no soporta canvas', async () => {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    await expect(service.render(punto, { width: 100, height: 80, zoom: 12 })).rejects.toThrow(
      'Canvas no disponible',
    );
  });
});
