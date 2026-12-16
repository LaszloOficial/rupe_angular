import { esPuntoValido, formatFolio, nombreCompleto, normalizar, parseFolio } from './utils';

describe('utils', () => {
  it('da formato de folio al id', () => {
    expect(formatFolio(1)).toBe('RU-001');
    expect(formatFolio(42)).toBe('RU-042');
    expect(formatFolio(1234)).toBe('RU-1234');
  });

  it('interpreta folios escritos de varias formas', () => {
    expect(parseFolio('RU-001')).toBe(1);
    expect(parseFolio(' ru-12 ')).toBe(12);
    expect(parseFolio('RU7')).toBe(7);
    expect(parseFolio('3')).toBe(3);
    expect(parseFolio('')).toBeNull();
    expect(parseFolio('RU-')).toBeNull();
    expect(parseFolio('abc')).toBeNull();
  });

  it('normaliza sin mayúsculas ni acentos, como la collation de la base de datos', () => {
    expect(normalizar('  Dálmata ')).toBe(normalizar('dalmata'));
    expect(normalizar('Maltés')).toBe('maltes');
  });

  it('valida puntos geográficos', () => {
    expect(esPuntoValido({ lat: 19.43, lng: -99.13 })).toBe(true);
    expect(esPuntoValido({ lat: 91, lng: 0 })).toBe(false);
    expect(esPuntoValido({ lat: 0, lng: -181 })).toBe(false);
    expect(esPuntoValido({ lat: NaN, lng: 0 })).toBe(false);
    expect(esPuntoValido(null)).toBe(false);
  });

  it('arma el nombre completo omitiendo lo que falta', () => {
    expect(nombreCompleto({ nombre: 'Ana', apellidoPaterno: 'López', apellidoMaterno: null })).toBe(
      'Ana López',
    );
    expect(nombreCompleto({ nombre: null, apellidoPaterno: null, apellidoMaterno: null })).toBe('');
  });
});
