import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Reporte } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { MascotaService } from '../../core/services/mascota.service';
import { NotificationService } from '../../core/services/notification.service';
import { ReporteService } from '../../core/services/reporte.service';
import { UsuarioService } from '../../core/services/usuario.service';
import { formatFolio } from '../../core/utils';
import { FolioPipe } from '../../shared/folio.pipe';
import { MapLinkComponent } from '../../shared/map-link.component';
import { PageHeadingComponent } from '../../shared/page-heading.component';
import { ReportDialogComponent } from '../../shared/report-dialog.component';
import { SightingsListComponent } from '../../shared/sightings-list.component';

@Component({
  selector: 'app-reports-list',
  imports: [
    RouterLink,
    DatePipe,
    DecimalPipe,
    FolioPipe,
    MapLinkComponent,
    PageHeadingComponent,
    ReportDialogComponent,
    SightingsListComponent,
  ],
  templateUrl: './reports-list.component.html',
})
export class ReportsListComponent {
  private readonly auth = inject(AuthService);
  private readonly reportes = inject(ReporteService);
  private readonly mascotas = inject(MascotaService);
  private readonly usuarios = inject(UsuarioService);
  private readonly notifications = inject(NotificationService);

  protected readonly isAdmin = computed(() => this.auth.role() === 'Administrador');
  protected readonly lista = computed(() =>
    this.isAdmin() ? this.reportes.reportes() : this.reportes.deUsuario(this.auth.userId() ?? -1),
  );

  /** Reporte cuya ficha está abierta (se resuelve contra el estado vigente). */
  protected readonly seleccionadoId = signal<number | null>(null);
  protected readonly seleccionado = computed(() => {
    const id = this.seleccionadoId();
    return id === null ? undefined : this.reportes.porId(id);
  });

  protected mascotaDe(r: Reporte) {
    return this.mascotas.byId(r.mascotaId);
  }
  protected duenoDe(r: Reporte): string {
    const m = this.mascotaDe(r);
    return (m && this.usuarios.byId(m.usuarioId)?.nombreUsuario) || '—';
  }

  protected cancelar(r: Reporte): void {
    const folio = formatFolio(r.id);
    if (!window.confirm(`¿Deseas cancelar el reporte ${folio}?`)) return;
    if (this.reportes.cancelar(r.id))
      this.notifications.success(`El reporte ${folio} fue cancelado.`);
  }
}
