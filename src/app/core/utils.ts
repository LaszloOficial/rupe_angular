/** Fecha local de hoy en formato yyyy-MM-dd (la que usan los <input type="date">). */
export function todayIso(): string {
  const d = new Date();
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
}

// Solo imágenes raster: Angular bloquea las URL data: de SVG por seguridad.
const IMAGE_TYPES = ['image/png', 'image/jpeg', 'image/webp', 'image/gif'];
export const IMAGE_ACCEPT = IMAGE_TYPES.join(',');

export function readImageAsDataUrl(file?: File | null): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file) return resolve('');
    if (!IMAGE_TYPES.includes(file.type))
      return reject(new Error('Selecciona un archivo de imagen válido.'));
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result));
    reader.onerror = () => reject(new Error('No fue posible leer la imagen.'));
    reader.readAsDataURL(file);
  });
}
