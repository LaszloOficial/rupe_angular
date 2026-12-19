import { formatearDireccion } from './geocoding';

describe('formatearDireccion', () => {
  it('arma «Calle Número, Colonia, Alcaldía, C.P.»', () => {
    expect(
      formatearDireccion({
        road: 'Avenida Universidad',
        house_number: '1000',
        suburb: 'Del Carmen',
        city_district: 'Coyoacán',
        city: 'Ciudad de México',
        postcode: '04100',
      }),
    ).toBe('Avenida Universidad 1000, Del Carmen, Coyoacán, C.P. 04100');
  });

  it('sin número exterior (frecuente en OpenStreetMap) deja solo la calle', () => {
    expect(
      formatearDireccion({
        road: 'Calle Xola',
        suburb: 'Narvarte Poniente',
        city_district: 'Benito Juárez',
      }),
    ).toBe('Calle Xola, Narvarte Poniente, Benito Juárez');
  });

  it('usa alternativas cuando faltan campos (barrio por colonia, ciudad por alcaldía)', () => {
    expect(
      formatearDireccion({
        pedestrian: 'Andador Central',
        neighbourhood: 'Centro',
        town: 'Toluca',
      }),
    ).toBe('Andador Central, Centro, Toluca');
  });

  it('no repite partes iguales consecutivas', () => {
    expect(formatearDireccion({ suburb: 'Iztapalapa', city_district: 'Iztapalapa' })).toBe(
      'Iztapalapa',
    );
  });

  it('devuelve null si no hay datos útiles', () => {
    expect(formatearDireccion(undefined)).toBeNull();
    expect(formatearDireccion({})).toBeNull();
    expect(formatearDireccion({ country: 'México', country_code: 'mx' })).toBeNull();
  });

  it('no excede los 255 caracteres de la columna', () => {
    expect(formatearDireccion({ road: 'x'.repeat(400) })?.length).toBe(255);
  });
});
