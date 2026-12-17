import { TILE_SIZE, worldPixel } from './map';

describe('worldPixel (proyección Web Mercator)', () => {
  it('el origen cae en el centro del mapa del mundo', () => {
    expect(worldPixel({ lat: 0, lng: 0 }, 0)).toEqual({ x: TILE_SIZE / 2, y: TILE_SIZE / 2 });
    expect(worldPixel({ lat: 0, lng: 0 }, 2)).toEqual({ x: 512, y: 512 });
  });

  it('el mapa se duplica con cada nivel de zoom', () => {
    const p = { lat: 19.4326, lng: -99.1332 };
    const z10 = worldPixel(p, 10);
    const z11 = worldPixel(p, 11);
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
    const { x, y } = worldPixel({ lat: 19.4326, lng: -99.1332 }, 10);
    expect([Math.floor(x / TILE_SIZE), Math.floor(y / TILE_SIZE)]).toEqual([230, 455]);
  });
});
