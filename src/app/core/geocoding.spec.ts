import { direccionEnLineas, direccionEnUnaLinea, formatearDireccion } from './geocoding';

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

describe('dirección en líneas (cuadro de texto)', () => {
  it('separa por comas y pone cada parte en una línea nueva', () => {
    expect(direccionEnLineas('Avenida Universidad 1000, Del Carmen, Coyoacán, C.P. 04100')).toBe(
      'Avenida Universidad 1000\nDel Carmen\nCoyoacán\nC.P. 04100',
    );
  });

  it('ignora espacios y comas sobrantes, y acepta valores vacíos', () => {
    expect(direccionEnLineas('  Calle A  ,, Colonia B ,')).toBe('Calle A\nColonia B');
    expect(direccionEnLineas('')).toBe('');
    expect(direccionEnLineas(null)).toBe('');
  });

  it('al guardar vuelve a una sola línea separada por comas', () => {
    expect(
      direccionEnUnaLinea('Avenida Universidad 1000\nDel Carmen\n\n  Coyoacán \r\nC.P. 04100'),
    ).toBe('Avenida Universidad 1000, Del Carmen, Coyoacán, C.P. 04100');
    expect(direccionEnUnaLinea('   \n ')).toBe('');
  });

  it('ida y vuelta conserva la dirección guardada y respeta el límite de 255 caracteres', () => {
    const guardada = 'Avenida Universidad 1000, Del Carmen, Coyoacán, C.P. 04100';
    expect(direccionEnUnaLinea(direccionEnLineas(guardada))).toBe(guardada);
    expect(direccionEnUnaLinea('x\n'.repeat(200))).toHaveLength(255);
  });
});
