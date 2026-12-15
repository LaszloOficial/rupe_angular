import { Injectable } from '@angular/core';
import { toDataURL } from 'qrcode';
import { Pet, Report } from '../models';

/** Ficha de búsqueda: código QR (generado en el navegador) y versión imprimible / PDF. */
@Injectable({ providedIn: 'root' })
export class ReportPrintService {
  async qrDataUrl(report: Report, pet?: Pet): Promise<string> {
    const options = { width: 180, margin: 1, errorCorrectionLevel: 'L' } as const;
    try {
      return await toDataURL(this.payload(report, pet, true), options);
    } catch {
      // Con muchos avistamientos el contenido excede la capacidad del QR: se omiten.
      return toDataURL(this.payload(report, pet, false), options);
    }
  }

  /** Abre la ventana de impresión. Devuelve false si el navegador bloqueó la ventana emergente. */
  print(report: Report, pet?: Pet): boolean {
    const win = window.open('', '_blank', 'width=850,height=700');
    if (!win) return false;
    this.qrDataUrl(report, pet)
      .catch(() => '')
      .then((qr) => {
        win.document.write(this.html(report, pet, qr));
        win.document.close();
        win.focus();
        setTimeout(() => win.print(), 500);
      });
    return true;
  }

  private payload(report: Report, pet: Pet | undefined, withSightings: boolean): string {
    return JSON.stringify({
      folio: report.id,
      mascota: report.pet,
      raza: pet?.breed || 'No especificada',
      color: pet?.color || 'No especificado',
      fechaExtravío: report.date,
      ultimaUbicacion: report.place,
      estado: report.status,
      ...(withSightings
        ? {
            avistamientos: report.sightings.map((s) => ({
              fecha: s.date,
              ubicacion: s.place,
              observaciones: s.notes,
            })),
          }
        : {}),
    });
  }

  private html(report: Report, pet: Pet | undefined, qr: string): string {
    const esc = (s: string) =>
      s.replace(
        /[&<>"']/g,
        (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c] ?? c,
      );
    const photo = pet?.photo
      ? `<img src="${esc(pet.photo)}" style="width:180px;height:150px;object-fit:cover;border-radius:10px"/>`
      : `<div style="width:180px;height:150px;background:#eaf3fa;border-radius:10px;display:grid;place-items:center;font-size:50px">🐕</div>`;
    const qrBlock = qr
      ? `<div class="qr"><img src="${qr}" width="150" height="150"/><p>Código QR del reporte</p></div>`
      : '';
    const sightings = report.sightings.length
      ? report.sightings
          .map(
            (s) =>
              `<p><b>${esc(s.date)} · ${esc(s.place)}</b><br>${esc(s.notes || 'Sin observaciones')}</p>`,
          )
          .join('')
      : '<p>Sin avistamientos registrados.</p>';

    return `<!doctype html><html lang="es"><head><meta charset="utf-8"><title>RUPE ${esc(report.id)}</title>
<style>body{font-family:Arial,sans-serif;color:#25364a;padding:35px}h1{color:#173b63}.row{display:flex;gap:28px;align-items:flex-start;margin:25px 0}.data p{margin:9px 0}.qr{margin-left:auto;text-align:center}.tag{background:#eaf3fa;padding:7px 12px;border-radius:15px}</style></head>
<body><h1>RUPE · Ficha de búsqueda</h1>
<p><b>Folio:</b> ${esc(report.id)} <span class="tag">${esc(report.status)}</span></p>
<div class="row">${photo}<div class="data"><h2>${esc(report.pet)}</h2>
<p><b>Raza:</b> ${esc(pet?.breed || 'No especificada')}</p><p><b>Color:</b> ${esc(pet?.color || 'No especificado')}</p>
<p><b>Fecha de extravío:</b> ${esc(report.date)}</p><p><b>Última ubicación conocida:</b> ${esc(report.place)}</p></div>${qrBlock}</div>
<h3>Avistamientos registrados</h3>${sightings}<hr>
<p style="font-size:11px;color:#718096">Este documento no contiene datos personales del tutor.</p></body></html>`;
  }
}
