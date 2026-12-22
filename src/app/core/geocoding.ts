/** Campos de dirección que devuelve Nominatim (solo los que se usan). */
export type DireccionNominatim = Record<string, string | undefined>;

/**
 * Arma una dirección al estilo mexicano: «Calle Número, Colonia, Alcaldía, C.P. 00000».
 * Devuelve null si el servicio no trajo ningún dato útil. Máximo 255 caracteres (columna de la base de datos).
 */
export function formatearDireccion(a: DireccionNominatim | null | undefined): string | null {
  if (!a) return null;
  const calle = a['road'] ?? a['pedestrian'] ?? a['footway'] ?? a['path'] ?? a['residential'];
  const linea = [calle, a['house_number']].filter(Boolean).join(' ');
  const colonia = a['suburb'] ?? a['neighbourhood'] ?? a['quarter'];
  const alcaldia =
    a['city_district'] ??
    a['borough'] ??
    a['municipality'] ??
    a['city'] ??
    a['town'] ??
    a['village'] ??
    a['county'] ??
    a['state'];
  const cp = a['postcode'] ? `C.P. ${a['postcode']}` : '';

  const partes: string[] = [];
  for (const parte of [linea, colonia, alcaldia, cp]) {
    if (parte && parte !== partes.at(-1)) partes.push(parte);
  }
  return partes.length ? partes.join(', ').slice(0, 255) : null;
}

/** «Calle 1, Colonia, Alcaldía» → una parte por línea, para el cuadro de texto. */
export function direccionEnLineas(direccion: string | null | undefined): string {
  return (direccion ?? '')
    .split(',')
    .map((parte) => parte.trim())
    .filter(Boolean)
    .join('\n');
}

/** Una parte por línea → «Calle 1, Colonia, Alcaldía», que es como se guarda (máx. 255 caracteres). */
export function direccionEnUnaLinea(texto: string): string {
  return texto
    .split(/\r?\n/)
    .map((parte) => parte.trim())
    .filter(Boolean)
    .join(', ')
    .slice(0, 255);
}
