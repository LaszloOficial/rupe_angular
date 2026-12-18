import { TestBed } from '@angular/core/testing';
import { Marcador } from '../map';
import { StaticMapService } from './static-map.service';

const ultimo: Marcador = { punto: { lat: 19.4326, lng: -99.1332 }, tipo: 'ultimo' };
const avistamientos: Marcador[] = [
  { punto: { lat: 19.435, lng: -99.131 }, tipo: 'avistamiento' },
  { punto: { lat: 19.43, lng: -99.135 }, tipo: 'avistamiento' },
];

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

  it('compone las teselas de OpenStreetMap, dibuja un punto por marcador y la atribución', async () => {
    const calls = fakeCanvas();
    const urls = fakeImages();
    const result = await service.render([...avistamientos, ultimo], { width: 160, height: 110 });

    expect(result.url).toBe('data:image/png;base64,MAPA');
    expect(urls.length).toBeGreaterThan(0);
    expect(urls.every((u) => u.startsWith('https://tile.openstreetmap.org/'))).toBe(true);
    expect(calls.filter((c) => c.startsWith('drawImage'))).toHaveLength(urls.length);
    expect(calls.filter((c) => c === 'arc(5)')).toHaveLength(3); // 2 azules + 1 rojo
    expect(calls).toContain('fillText(3)'); // atribución
  });

  it('con dots:false no dibuja los puntos pero devuelve sus posiciones para superponerlos', async () => {
    const calls = fakeCanvas();
    fakeImages();
    const result = await service.render([...avistamientos, ultimo], {
      width: 160,
      height: 110,
      dots: false,
    });

    expect(calls.filter((c) => c === 'arc(5)')).toHaveLength(0);
    expect(result.dots.map((d) => d.tipo)).toEqual(['avistamiento', 'avistamiento', 'ultimo']);
    for (const d of result.dots) {
      expect(d.x).toBeGreaterThan(0);
      expect(d.x).toBeLessThan(160);
      expect(d.y).toBeGreaterThan(0);
      expect(d.y).toBeLessThan(110);
    }
  });

  it('un solo punto queda en el centro de la imagen', async () => {
    fakeCanvas();
    fakeImages();
    const { dots } = await service.render([ultimo], { width: 160, height: 110, dots: false });
    expect(dots[0].x).toBeCloseTo(80, 3);
    expect(dots[0].y).toBeCloseTo(55, 3);
  });

  it('reutiliza el resultado de un mapa ya generado', async () => {
    fakeCanvas();
    const urls = fakeImages();
    await service.render([ultimo], { width: 100, height: 80 });
    const cargadas = urls.length;
    await service.render([ultimo], { width: 100, height: 80 });
    expect(urls.length).toBe(cargadas);
  });

  it('rechaza si no se puede cargar ninguna tesela, y permite reintentar', async () => {
    fakeCanvas();
    fakeImages(true);
    await expect(service.render([ultimo], { width: 100, height: 80 })).rejects.toThrow();

    fakeImages(false);
    await expect(service.render([ultimo], { width: 100, height: 80 })).resolves.toMatchObject({
      url: expect.stringContaining('data:image/png'),
    });
  });

  it('rechaza si no hay puntos o el navegador no soporta canvas', async () => {
    await expect(service.render([], { width: 100, height: 80 })).rejects.toThrow('No hay puntos');
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(null);
    await expect(service.render([ultimo], { width: 100, height: 80 })).rejects.toThrow(
      'Canvas no disponible',
    );
  });
});
