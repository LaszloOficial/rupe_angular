import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { Reporte, ReporteHistorial } from '../core/models';
import { MascotaService } from '../core/services/mascota.service';
import { NotificationService } from '../core/services/notification.service';
import { RazaService } from '../core/services/raza.service';
import { Ficha, ReportPrintService } from '../core/services/report-print.service';
import { ReporteService } from '../core/services/reporte.service';
import { FolioPipe } from './folio.pipe';
import { MapLinkComponent } from './map-link.component';
import { MiniMapComponent } from './mini-map.component';
import { ModalComponent } from './modal.component';
import { SightingsListComponent } from './sightings-list.component';

const monto = (v: number | null) => (v === null ? 'sin recompensa' : `$${v}`);

/** Ficha de búsqueda de un reporte, con QR e historial, y opción de imprimir / guardar como PDF. */
@Component({
  selector: 'app-report-dialog',
  imports: [
    DatePipe,
    DecimalPipe,
    FolioPipe,
    MapLinkComponent,
    MiniMapComponent,
    ModalComponent,
    SightingsListComponent,
  ],
  templateUrl: './report-dialog.component.html',
  styleUrl: './report-dialog.component.css',
})
export class ReportDialogComponent {
  readonly report = input.required<Reporte>();
  readonly closed = output<void>();

  private readonly mascotas = inject(MascotaService);
  private readonly razas = inject(RazaService);
  private readonly reportes = inject(ReporteService);
  private readonly printer = inject(ReportPrintService);
  private readonly notifications = inject(NotificationService);

  protected readonly mascota = computed(() => this.mascotas.byId(this.report().mascotaId));
  protected readonly fotos = computed(() => this.mascota()?.fotos ?? []);
  protected readonly colores = computed(() =>
    [this.mascota()?.colorPrincipal, this.mascota()?.colorSecundario].filter(Boolean).join(' y '),
  );
  protected readonly historial = computed(() => this.reportes.historialDe(this.report().id));
  protected readonly ficha = computed<Ficha>(() => {
    const mascota = this.mascota();
    return {
      reporte: this.report(),
      mascota,
      razaNombre: (mascota && this.razas.byId(mascota.razaId)?.nombre) || 'No especificada',
    };
  });
  protected readonly qr = signal('');

  constructor() {
    effect((onCleanup) => {
      let cancelled = false;
      onCleanup(() => (cancelled = true));
      this.printer
        .qrDataUrl(this.ficha())
        .catch(() => '')
        .then((url) => !cancelled && this.qr.set(url));
    });
  }

  protected print(): void {
    if (!this.printer.print(this.ficha())) {
      this.notifications.error('Permite las ventanas emergentes para generar el PDF.');
    }
  }

  protected describir(h: ReporteHistorial): string {
    if (h.tipoEvento === 'Creación') {
      return (
        `Reporte creado (${h.estadoNuevo})` +
        (h.recompensaNueva !== null ? ` con recompensa de ${monto(h.recompensaNueva)}` : '')
      );
    }
    const cambios: string[] = [];
    if (h.estadoAnterior !== h.estadoNuevo)
      cambios.push(`Estado: ${h.estadoAnterior} → ${h.estadoNuevo}`);
    if (h.recompensaAnterior !== h.recompensaNueva) {
      cambios.push(`Recompensa: ${monto(h.recompensaAnterior)} → ${monto(h.recompensaNueva)}`);
    }
    return cambios.join(' · ') || 'Modificación';
  }
}
