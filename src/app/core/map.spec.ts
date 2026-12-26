import {
  CDMX,
  TILE_SIZE,
  fitView,
  marcadoresDe,
  pixelToPunto,
  textoComoElemento,
  worldPixel,
} from './map';
import { Reporte } from './models';

describe('proyección Web Mercator', () => {
  it('el origen cae en el centro del mapa del mundo', () => {
    expect(worldPixel({ lat: 0, lng: 0 }, 0)).toEqual({ x: TILE_SIZE / 2, y: TILE_SIZE / 2 });
    expect(worldPixel({ lat: 0, lng: 0 }, 2)).toEqual({ x: 512, y: 512 });
  });

  it('el mapa se duplica con cada nivel de zoom', () => {
    const z10 = worldPixel(CDMX, 10);
    const z11 = worldPixel(CDMX, 11);
    expect(z11.x).toBeCloseTo(z10.x * 2, 6);
    expect(z11.y).toBeCloseTo(z10.y * 2, 6);
  });

  it('el oeste queda a la izquierda y el norte arriba', () => {
    expect(worldPixel({ lat: 0, lng: -180 }, 1).x).toBe(0);
    expect(worldPixel({ lat: 60, lng: 0 }, 3).y).toBeLessThan(
      worldPixel({ lat: -60, lng: 0 }, 3).y,
    );
  });

  it('la Ciudad de México cae en la tesela esperada a zoom 10', () => {
    const { x, y } = worldPixel(CDMX, 10);
    expect([Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE)]).toEqual([230, 455]);
  });

  it('pixelToPunto es la operación inversa de worldPixel', () => {
    for (const p of [CDMX, { lat: -33.45, lng: -70.66 }, { lat: 51.5, lng: -0.12 }]) {
      const { x, y } = worldPixel(p, 12);
      const back = pixelToPunto(x, y, 12);
      expect(back.lat).toBeCloseTo(p.lat, 6);
      expect(back.lng).toBeCloseTo(p.lng, 6);
    }
  });
});

describe('fitView', () => {
  it('con un solo punto usa el zoom máximo y lo centra', () => {
    const view = fitView([CDMX], 300, 200, 15);
    expect(view.zoom).toBe(15);
    expect(view.center.lat).toBeCloseTo(CDMX.lat, 6);
    expect(view.center.lng).toBeCloseTo(CDMX.lng, 6);
  });

  it('puntos cercanos conservan el zoom máximo', () => {
    const cerca = { lat: CDMX.lat + 0.0005, lng: CDMX.lng + 0.0005 };
    expect(fitView([CDMX, cerca], 300, 200, 15).zoom).toBe(15);
  });

  it('puntos lejanos reducen el zoom hasta que todos caben en el mapa', () => {
    const monterrey = { lat: 25.6866, lng: -100.3161 };
    const { zoom, center } = fitView([CDMX, monterrey], 300, 200, 15);
    expect(zoom).toBeLessThan(15);
    const c = worldPixel(center, zoom);
    for (const p of [CDMX, monterrey]) {
      const px = worldPixel(p, zoom);
      expect(Math.abs(px.x - c.x)).toBeLessThanOrEqual(150 - 24);
      expect(Math.abs(px.y - c.y)).toBeLessThanOrEqual(100 - 24);
    }
  });
});

describe('marcadoresDe', () => {
  it('devuelve los avistamientos (azul) y, al final, el último lugar visto (rojo)', () => {
    const reporte = {
      lugarVistoUltimaVez: { lat: 19.1, lng: -99.1 },
      avistamientos: [{ lugar: { lat: 19.2, lng: -99.2 } }, { lugar: { lat: 19.3, lng: -99.3 } }],
    } as Reporte;
    expect(marcadoresDe(reporte).map((m) => m.tipo)).toEqual([
      'avistamiento',
      'avistamiento',
      'ultimo',
    ]);
    expect(marcadoresDe(reporte).at(-1)?.punto).toEqual({ lat: 19.1, lng: -99.1 });
  });
});

describe('textoComoElemento', () => {
  it('muestra siempre como texto, nunca como HTML, lo que escriben las personas', () => {
    const peligroso = '<img src=x onerror="alert(1)"><b>Max</b>';
    const el = textoComoElemento(peligroso);
    expect(el.textContent).toBe(peligroso);
    expect(el.children).toHaveLength(0); // no se creó ningún elemento
    expect(el.innerHTML).not.toContain('<img');
  });
});
