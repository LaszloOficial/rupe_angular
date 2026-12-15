import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { ReportService } from '../../core/services/report.service';
import { PageHeadingComponent } from '../../shared/page-heading.component';
import { ReportDialogComponent } from '../../shared/report-dialog.component';
import { SightingsListComponent } from '../../shared/sightings-list.component';

@Component({
  selector: 'app-reports-list',
  imports: [RouterLink, PageHeadingComponent, SightingsListComponent, ReportDialogComponent],
  templateUrl: './reports-list.component.html',
})
export class ReportsListComponent {
  private readonly auth = inject(AuthService);
  private readonly reports = inject(ReportService);
  private readonly notifications = inject(NotificationService);

  protected readonly isAdmin = computed(() => this.auth.role() === 'Administrador');
  protected readonly list = computed(() =>
    this.isAdmin() ? this.reports.reports() : this.reports.forUser(this.auth.username()),
  );

  /** Folio del reporte cuya ficha está abierta (se resuelve contra el estado vigente). */
  protected readonly selectedId = signal<string | null>(null);
  protected readonly selected = computed(() => {
    const id = this.selectedId();
    return id ? this.reports.findByFolio(id) : undefined;
  });

  protected cancel(id: string): void {
    if (!window.confirm(`¿Deseas cancelar el reporte ${id}?`)) return;
    if (this.reports.cancel(id)) this.notifications.success(`El reporte ${id} fue cancelado.`);
  }
}
