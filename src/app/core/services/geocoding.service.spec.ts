import { TestBed } from '@angular/core/testing';
import { GeocodingService } from './geocoding.service';

const A = { lat: 19.3467, lng: -99.1618 };
const B = { lat: 19.3727, lng: -99.1587 };
const UNIVERSIDAD = {
  road: 'Avenida Universidad',
  house_number: '1000',
  suburb: 'Del Carmen',
  city_district: 'Coyoacán',
  postcode: '04100',
};
const respuesta = (address: Record<string, string>, ok = true, status = 200) => ({
  ok,
  status,
  json: async () => ({ address }),
});

describe('GeocodingService', () => {
  let service: GeocodingService;
  let fetchMock: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    vi.useFakeTimers();
    fetchMock = vi.fn().mockResolvedValue(respuesta(UNIVERSIDAD));
    vi.stubGlobal('fetch', fetchMock);
    service = TestBed.inject(GeocodingService);
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllGlobals();
  });

  it('consulta Nominatim en español y devuelve la dirección formateada', async () => {
    const pendiente = service.direccionDe(A);
    await vi.advanceTimersByTimeAsync(0);
    await expect(pendiente).resolves.toBe(
      'Avenida Universidad 1000, Del Carmen, Coyoacán, C.P. 04100',
    );

    const url = String(fetchMock.mock.calls[0][0]);
    expect(url).toContain('https://nominatim.openstreetmap.org/reverse');
    expect(url).toContain('format=jsonv2');
    expect(url).toContain('accept-language=es');
    expect(url).toContain('lat=19.3467');
    expect(url).toContain('lon=-99.1618');
  });

  it('responde desde la caché cuando se repite el punto', async () => {
    const primera = service.direccionDe(A);
    await vi.advanceTimersByTimeAsync(0);
    await primera;
    await expect(service.direccionDe(A)).resolves.toContain('Avenida Universidad');
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });

  it('espera al menos 1 segundo entre peticiones (límite del servidor público)', async () => {
    const primera = service.direccionDe(A);
    const segunda = service.direccionDe(B);
    await vi.advanceTimersByTimeAsync(0);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    await vi.advanceTimersByTimeAsync(1000);
    expect(fetchMock).toHaveBeenCalledTimes(1); // todavía no pasa el intervalo
    await vi.advanceTimersByTimeAsync(200);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    await Promise.all([primera, segunda]);
  });

  it('devuelve null cuando el servicio no tiene datos del punto', async () => {
    fetchMock.mockResolvedValue(respuesta({}));
    const pendiente = service.direccionDe(A);
    await vi.advanceTimersByTimeAsync(0);
    await expect(pendiente).resolves.toBeNull();
  });

  it('rechaza si el servicio responde con error', async () => {
    fetchMock.mockResolvedValue(respuesta({}, false, 503));
    const pendiente = service.direccionDe(A);
    const resultado = expect(pendiente).rejects.toThrow('503');
    await vi.advanceTimersByTimeAsync(0);
    await resultado;
  });

  it('una búsqueda ya cancelada no llega a consultar', async () => {
    const control = new AbortController();
    control.abort();
    await expect(service.direccionDe(A, control.signal)).rejects.toMatchObject({
      name: 'AbortError',
    });
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it('si el punto cambia mientras espera su turno, la búsqueda vieja no se envía', async () => {
    const primera = service.direccionDe(A);
    const control = new AbortController();
    const segunda = service.direccionDe(B, control.signal);
    const cancelada = expect(segunda).rejects.toMatchObject({ name: 'AbortError' });
    await vi.advanceTimersByTimeAsync(0);
    control.abort(); // la persona hizo clic en otro lugar
    await vi.advanceTimersByTimeAsync(2000);
    await cancelada;
    await primera;
    expect(fetchMock).toHaveBeenCalledTimes(1);
  });
});
