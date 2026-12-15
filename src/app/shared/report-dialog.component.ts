import { Component, computed, effect, inject, input, output, signal } from '@angular/core';
import { Report } from '../core/models';
import { NotificationService } from '../core/services/notification.service';
import { PetService } from '../core/services/pet.service';
import { ReportPrintService } from '../core/services/report-print.service';
import { ModalComponent } from './modal.component';

/** Ficha de búsqueda de un reporte, con QR y opción de imprimir / guardar como PDF. */
@Component({
  selector: 'app-report-dialog',
  imports: [ModalComponent],
  templateUrl: './report-dialog.component.html',
  styleUrl: './report-dialog.component.css',
})
export class ReportDialogComponent {
  readonly report = input.required<Report>();
  readonly closed = output<void>();

  private readonly pets = inject(PetService);
  private readonly printer = inject(ReportPrintService);
  private readonly notifications = inject(NotificationService);

  protected readonly pet = computed(() => this.pets.findForReport(this.report()));
  protected readonly qr = signal('');

  constructor() {
    effect((onCleanup) => {
      let cancelled = false;
      onCleanup(() => (cancelled = true));
      this.printer
        .qrDataUrl(this.report(), this.pet())
        .catch(() => '')
        .then((url) => !cancelled && this.qr.set(url));
    });
  }

  protected print(): void {
    const opened = this.printer.print(this.report(), this.pet());
    if (!opened) this.notifications.error('Permite las ventanas emergentes para generar el PDF.');
  }
}
