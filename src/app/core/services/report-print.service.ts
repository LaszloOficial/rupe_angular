import { Injectable } from '@angular/core';
import { toDataURL } from 'qrcode';
import { Mascota, Reporte } from '../models';
import { formatFecha, formatFolio, formatPunto } from '../utils';

/** Datos que componen la ficha de búsqueda de un reporte. */
export interface Ficha {
  reporte: Reporte;
  mascota?: Mascota;
  razaNombre: string;
}

/** Ficha de búsqueda: código QR (generado en el navegador) y versión imprimible / PDF. */
@Injectable({ providedIn: 'root' })
export class ReportPrintService {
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
    const win = window.open('', '_blank', 'width=850,height=700');
    if (!win) return false;
    this.qrDataUrl(ficha)
      .catch(() => '')
      .then((qr) => {
        win.document.write(this.html(ficha, qr));
        win.document.close();
        win.focus();
        setTimeout(() => win.print(), 500);
      });
    return true;
  }

  private colores(m?: Mascota): string {
    return [m?.colorPrincipal, m?.colorSecundario].filter(Boolean).join(' y ') || 'No especificado';
  }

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
      lugar: r.lugarVistoUltimaVez,
      recompensa: r.recompensa,
      estado: r.estado,
      ...(withAvistamientos
        ? {
            avistamientos: r.avistamientos.map((a) => ({
              fecha: a.fecha,
              lugar: a.lugar,
              observaciones: a.observaciones,
            })),
          }
        : {}),
    });
  }

  private html(ficha: Ficha, qr: string): string {
    const { reporte: r, mascota: m, razaNombre } = ficha;
    const esc = (s: string) =>
      s.replace(
        /[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
      );
    const foto = m?.fotos[0];
    const fotoHtml = foto
      ? `<img src="${esc(foto.src)}" style="width:180px;height:150px;object-fit:cover;border-radius:10px"/>`
      : `<div style="width:180px;height:150px;background:#eaf3fa;border-radius:10px;display:grid;place-items:center;font-size:50px">🐕</div>`;
    const qrBlock = qr
      ? `<div class="qr"><img src="${qr}" width="150" height="150"/><p>Código QR del reporte</p></div>`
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
              `<p><b>${esc(formatFecha(a.fecha))} · ${esc(formatPunto(a.lugar))}</b><br>${esc(a.observaciones ?? 'Sin observaciones')}</p>`,
          )
          .join('')
      : '<p>Sin avistamientos registrados.</p>';

    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>RUPE ${esc(formatFolio(r.id))}</title>
<style>body{font-family:Arial,sans-serif;color:#25364a;padding:35px}h1{color:#173b63}.row{display:flex;gap:28px;align-items:flex-start;margin:25px 0}.data p{margin:9px 0}.qr{margin-left:auto;text-align:center}.tag{background:#eaf3fa;padding:7px 12px;border-radius:15px}</style></head>
<body><h1>RUPE · Ficha de búsqueda</h1>
<p><b>Folio:</b> ${esc(formatFolio(r.id))} <span class="tag">${esc(r.estado)}</span></p>
<div class="row">${fotoHtml}<div class="data"><h2>${esc(m?.nombre ?? '')}</h2>
<p><b>Raza:</b> ${esc(razaNombre)}</p><p><b>Sexo:</b> ${esc(m?.sexo ?? '')}</p><p><b>Color:</b> ${esc(this.colores(m))}</p>${senas}
<p><b>Visto por última vez:</b> ${esc(formatFecha(r.fechaVistoUltimaVez))}</p><p><b>Lugar:</b> ${esc(formatPunto(r.lugarVistoUltimaVez))}</p>${recompensa}</div>${qrBlock}</div>
<h3>Avistamientos registrados</h3>${avistamientos}<hr>
<p style="font-size:11px;color:#718096">Este documento no contiene datos personales del tutor.</p></body></html>`;
  }
}
