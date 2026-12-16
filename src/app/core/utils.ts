import { Foto, MimeType, Punto } from './models';

const pad = (n: number) => String(n).padStart(2, '0');

/** Fecha local de hoy (yyyy-MM-dd), la que usan los <input type="date">. */
export function todayIso(): string {
  const d = new Date();
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

/** Fecha y hora locales actuales (yyyy-MM-ddTHH:mm), la que usan los <input type="datetime-local">. */
export function nowLocalIso(): string {
  const d = new Date();
  return `${todayIso()}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

/** yyyy-MM-ddTHH:mm → dd/MM/yyyy HH:mm */
export function formatFecha(iso: string): string {
  const [date, time = ''] = iso.split('T');
  const [y, m, d] = date.split('-');
  return `${d}/${m}/${y} ${time}`.trim();
}

let sequence = Date.now();
/** Id único para elementos creados en el cliente (fotos). */
export const newId = (): number => ++sequence;
/** Siguiente id consecutivo, como AUTO_INCREMENT. */
export const nextId = (items: { id: number }[]): number =>
  Math.max(0, ...items.map((i) => i.id)) + 1;

/** Folio visible de un reporte: id 1 → «RU-001». */
export const formatFolio = (id: number): string => 'RU-' + String(id).padStart(3, '0');

/** «RU-001», «ru-1» o «1» → 1. Devuelve null si no tiene forma de folio. */
export function parseFolio(text: string): number | null {
  const match = /^\s*(?:ru-?)?(\d+)\s*$/i.exec(text);
  return match ? Number(match[1]) : null;
}

/** Minúsculas y sin acentos: así compara la base de datos (collation utf8mb4_0900_ai_ci). */
export const normalizar = (s: string): string =>
  s
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase()
    .trim();

export const nombreCompleto = (p: {
  nombre: string | null;
  apellidoPaterno: string | null;
  apellidoMaterno: string | null;
}): string => [p.nombre, p.apellidoPaterno, p.apellidoMaterno].filter(Boolean).join(' ');

export function esPuntoValido(p: Punto | null): p is Punto {
  return (
    !!p &&
    Number.isFinite(p.lat) &&
    Number.isFinite(p.lng) &&
    Math.abs(p.lat) <= 90 &&
    Math.abs(p.lng) <= 180
  );
}
export const formatPunto = (p: Punto): string => `${p.lat.toFixed(5)}, ${p.lng.toFixed(5)}`;
export const mapUrl = (p: Punto): string =>
  `https://www.openstreetmap.org/?mlat=${p.lat}&mlon=${p.lng}#map=17/${p.lat}/${p.lng}`;

// Tipos que acepta la columna `foto.mime_type`; el tamaño máximo es el de un MEDIUMBLOB.
export const IMAGE_TYPES: MimeType[] = ['image/jpeg', 'image/png', 'image/gif', 'image/webp'];
export const IMAGE_ACCEPT = IMAGE_TYPES.join(',');
export const MAX_IMAGE_BYTES = 16_777_215;

export function readFoto(file: File): Promise<Foto> {
  return new Promise((resolve, reject) => {
    const mimeType = IMAGE_TYPES.find((t) => t === file.type);
    if (!mimeType)
      return reject(new Error('Selecciona una imagen válida (JPEG, PNG, GIF o WebP).'));
    if (file.size > MAX_IMAGE_BYTES)
      return reject(new Error(`La imagen «${file.name}» supera el máximo de 16 MB.`));
    const reader = new FileReader();
    reader.onload = () => resolve({ id: newId(), mimeType, src: String(reader.result) });
    reader.onerror = () => reject(new Error('No fue posible leer la imagen.'));
    reader.readAsDataURL(file);
  });
}
