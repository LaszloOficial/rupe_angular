import { Injectable, inject } from '@angular/core';
import { toDataURL } from 'qrcode';
import { COLOR_AVISTAMIENTO, COLOR_ULTIMO, marcadoresDe } from '../map';
import { Mascota, Reporte } from '../models';
import { formatFecha, formatFolio } from '../utils';
import { StaticMapService } from './static-map.service';

/** Datos que componen la ficha de búsqueda de un reporte. */
export interface Ficha {
  reporte: Reporte;
  mascota?: Mascota;
  razaNombre: string;
}

/** Ficha de búsqueda: código QR y mapa (generados en el navegador) y versión imprimible / PDF. */
@Injectable({ providedIn: 'root' })
export class ReportPrintService {
  private readonly maps = inject(StaticMapService);

  async qrDataUrl(ficha: Ficha): Promise<string> {
    const options = { width: 180, margin: 1, errorCorrectionLevel: 'L' } as const;
    try {
      return await toDataURL(this.payload(ficha, true), options);
    } catch {
      // Con muchos avistamientos el contenido excede la capacidad del QR: se omiten.
      return toDataURL(this.payload(ficha, false), options);
    }
  }

  /** Abre la ventana de impresión. Devuelve false si el navegador bloqueó la ventana emergente. */
  print(ficha: Ficha): boolean {
    const win = window.open('', '_blank', 'width=900,height=800');
    if (!win) return false;
    Promise.all([
      this.qrDataUrl(ficha).catch(() => ''),
      this.maps
        .render(marcadoresDe(ficha.reporte), { width: 380, height: 230, maxZoom: 15 })
        .then((r) => r.url)
        .catch(() => ''),
    ]).then(async ([qr, mapa]) => {
      if (win.closed) return;
      win.document.write(this.html(ficha, qr, mapa));
      win.document.close();
      await this.imagesLoaded(win);
      win.focus();
      win.print();
    });
    return true;
  }

  /** Espera a que se carguen todas las imágenes del documento antes de imprimir. */
  private imagesLoaded(win: Window): Promise<void> {
    const pending = Array.from(win.document.images)
      .filter((img) => !img.complete)
      .map(
        (img) =>
          new Promise<void>((resolve) => {
            img.addEventListener('load', () => resolve());
            img.addEventListener('error', () => resolve());
          }),
      );
    return Promise.all(pending).then(() => undefined);
  }

  private colores(m?: Mascota): string {
    return [m?.colorPrincipal, m?.colorSecundario].filter(Boolean).join(' y ') || 'No especificado';
  }

  /** Contenido del QR. No incluye coordenadas: la ubicación se ve en el mapa de la ficha. */
  private payload(
    { reporte: r, mascota: m, razaNombre }: Ficha,
    withAvistamientos: boolean,
  ): string {
    return JSON.stringify({
      folio: formatFolio(r.id),
      mascota: m?.nombre,
      raza: razaNombre,
      sexo: m?.sexo,
      color: this.colores(m),
      vistoUltimaVez: r.fechaVistoUltimaVez,
      recompensa: r.recompensa,
      direccion: r.direccionVistoUltimaVez,
      estado: r.estado,
      ...(withAvistamientos
        ? {
            avistamientos: r.avistamientos.map((a) => ({
              fecha: a.fecha,
              direccion: a.direccionLugar,
              observaciones: a.observaciones,
            })),
          }
        : {}),
    });
  }

  private html(ficha: Ficha, qr: string, mapa: string): string {
    const { reporte: r, mascota: m, razaNombre } = ficha;
    const esc = (s: string) =>
      s.replace(
        /[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
      );
    const dot = (color: string) => `<span class="dot" style="background:${color}"></span>`;

    // La primera foto es la principal (más grande); el resto va en una galería: se incluyen todas.
    const [principal, ...otras] = m?.fotos ?? [];
    const fotoPrincipal = principal
      ? `<img class="main-photo" src="${esc(principal.src)}" alt="Fotografía principal"/>`
      : `<div class="main-photo empty">🐕</div>`;
    const galeria = otras.length
      ? `<section><h3>Más fotografías de ${esc(m?.nombre ?? '')}</h3><div class="gallery">${otras
          .map((f) => `<img src="${esc(f.src)}" alt="Fotografía"/>`)
          .join('')}</div></section>`
      : '';
    const qrBlock = qr
      ? `<div class="qr"><img src="${qr}" width="150" height="150" alt="Código QR"/><p>Código QR del reporte</p></div>`
      : '';
    const leyenda = `<p class="legend">${dot(COLOR_ULTIMO)}Último lugar visto ${dot(COLOR_AVISTAMIENTO)}Avistamientos</p>`;
    const mapaBlock = mapa
      ? `<div class="mapbox"><img class="map" src="${mapa}" width="380" height="230" alt="Mapa del último lugar visto y de los avistamientos"/>${leyenda}</div>`
      : '';
    const lugar = r.direccionVistoUltimaVez
      ? `<p><b>Lugar:</b> ${esc(r.direccionVistoUltimaVez)}</p>`
      : '';
    const recompensa =
      r.recompensa !== null
        ? `<p><b>Recompensa:</b> $${esc(r.recompensa.toLocaleString('es-MX'))}</p>`
        : '';
    const senas = m?.descripcion ? `<p><b>Señas particulares:</b> ${esc(m.descripcion)}</p>` : '';
    const avistamientos = r.avistamientos.length
      ? r.avistamientos
          .map(
            (a) =>
              `<div class="sighting"><b>${dot(COLOR_AVISTAMIENTO).replace('class="dot"', 'class="dot first"')}${esc(formatFecha(a.fecha))}</b>${a.direccionLugar ? `<br>${esc(a.direccionLugar)}` : ''}<br>${esc(
                a.observaciones ?? 'Sin observaciones',
              )}${a.fotos.length ? `<div>${a.fotos.map((f) => `<img src="${esc(f.src)}" alt="Fotografía del avistamiento"/>`).join('')}</div>` : ''}</div>`,
          )
          .join('')
      : '<p>Sin avistamientos registrados.</p>';

    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>RUPE ${esc(formatFolio(r.id))}</title>
<style>
@page{margin:14mm}
body{font-family:Arial,sans-serif;color:#25364a;padding:28px;font-size:13px;-webkit-print-color-adjust:exact;print-color-adjust:exact}
h1{color:#173b63;margin:0 0 6px}h2{color:#173b63;margin:0 0 8px}h3{color:#173b63;margin:18px 0 8px}
.tag{background:#eaf3fa;padding:6px 12px;border-radius:15px;margin-left:6px}
.top,.where{display:flex;gap:24px;align-items:flex-start;margin:18px 0}
.main-photo{width:240px;height:200px;object-fit:cover;border-radius:12px;flex:none}
.main-photo.empty{background:#eaf3fa;display:grid;place-items:center;font-size:64px}
.data{flex:1}.data p{margin:7px 0}
.qr{text-align:center;flex:none}.qr p{margin:4px 0;font-size:11px}
.map{border:1px solid #c9d4df;border-radius:10px;display:block}
.mapbox{flex:none}.legend{margin:6px 0 0;font-size:11px;color:#4a5b6e}
.dot{display:inline-block;width:11px;height:11px;border-radius:50%;margin:0 5px 0 12px;vertical-align:middle;border:1.5px solid #fff;box-shadow:0 0 0 1px #9aa8b6}
.legend .dot:first-child,.dot.first{margin-left:0}
.gallery{display:flex;flex-wrap:wrap;gap:8px}
.gallery img{width:150px;height:120px;object-fit:cover;border-radius:8px}
.sighting{margin:8px 0;padding:8px 10px;border:1px solid #e1e8ef;border-radius:8px;break-inside:avoid}
.sighting img{width:110px;height:86px;object-fit:cover;border-radius:6px;margin:6px 6px 0 0}
section,.top,.where{break-inside:avoid}
</style></head>
<body><h1>RUPE · Ficha de búsqueda</h1>
<p><b>Folio:</b> ${esc(formatFolio(r.id))} <span class="tag">${esc(r.estado)}</span></p>
<div class="top">${fotoPrincipal}<div class="data"><h2>${esc(m?.nombre ?? '')}</h2>
<p><b>Raza:</b> ${esc(razaNombre)}</p><p><b>Sexo:</b> ${esc(m?.sexo ?? '')}</p><p><b>Color:</b> ${esc(this.colores(m))}</p>${senas}${recompensa}</div>${qrBlock}</div>
<section class="where">${mapaBlock}<div class="data"><h3 style="margin-top:0">Visto por última vez</h3>
<p><b>Fecha y hora:</b> ${esc(formatFecha(r.fechaVistoUltimaVez))}</p>${lugar}</div></section>
${galeria}
<h3>Avistamientos registrados</h3>${avistamientos}<hr>
<p style="font-size:11px;color:#718096">Este documento no contiene datos personales del tutor.</p></body></html>`;
  }
}
