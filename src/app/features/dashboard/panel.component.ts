import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { MascotaService } from '../../core/services/mascota.service';
import { ReporteService } from '../../core/services/reporte.service';
import { UsuarioService } from '../../core/services/usuario.service';
import { FolioPipe } from '../../shared/folio.pipe';
import { PageHeadingComponent } from '../../shared/page-heading.component';
import { SightingsListComponent } from '../../shared/sightings-list.component';
import { StatCardComponent } from '../../shared/stat-card.component';

@Component({
  selector: 'app-panel',
  imports: [DatePipe, FolioPipe, PageHeadingComponent, StatCardComponent, SightingsListComponent],
  template: `
    <app-page-heading
      [title]="'Panel de ' + auth.role()"
      subtitle="Bienvenido a RUPE. Consulta las opciones disponibles."
    />

    <div class="stat-grid">
      @if (isTutor()) {
        <app-stat-card
          label="Mis mascotas"
          [value]="misMascotas().length"
          detail="Mascotas registradas"
        />
        <app-stat-card label="Mis reportes" [value]="activos()" detail="Reportes activos" />
        <app-stat-card label="Reportes resueltos" [value]="resueltos()" detail="Casos concluidos" />
      } @else {
        <app-stat-card
          label="Usuarios"
          [value]="usuarios.usuarios().length"
          detail="Usuarios registrados"
        />
        <app-stat-card
          label="Mascotas"
          [value]="mascotas.mascotas().length"
          detail="Registradas en RUPE"
        />
        <app-stat-card label="Reportes activos" [value]="activos()" detail="Casos en seguimiento" />
        <app-stat-card
          label="Avistamientos"
          [value]="reportes.totalAvistamientos()"
          detail="Avistamientos registrados"
        />
      }
    </div>

    <h3 class="section-title">Actividad reciente</h3>
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Folio</th>
            <th>Mascota</th>
            <th>Visto por última vez</th>
            <th>Estado</th>
            <th>Avistamientos</th>
          </tr>
        </thead>
        <tbody>
          @for (r of recientes(); track r.id) {
            <tr>
              <td>{{ r.id | folio }}</td>
              <td>{{ mascotas.byId(r.mascotaId)?.nombre }}</td>
              <td>{{ r.fechaVistoUltimaVez | date: 'dd/MM/yyyy HH:mm' }}</td>
              <td>{{ r.estado }}</td>
              <td><app-sightings-list [report]="r" /></td>
            </tr>
          } @empty {
            <tr>
              <td colspan="5" class="muted">Aún no hay reportes.</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class PanelComponent {
  protected readonly auth = inject(AuthService);
  protected readonly mascotas = inject(MascotaService);
  protected readonly reportes = inject(ReporteService);
  protected readonly usuarios = inject(UsuarioService);

  protected readonly isTutor = computed(() => this.auth.role() === 'Tutor');
  protected readonly misMascotas = computed(() =>
    this.mascotas.deUsuario(this.auth.userId() ?? -1),
  );
  private readonly alcance = computed(() =>
    this.isTutor() ? this.reportes.deUsuario(this.auth.userId() ?? -1) : this.reportes.reportes(),
  );
  protected readonly activos = computed(
    () => this.alcance().filter((r) => r.estado === 'Activo').length,
  );
  protected readonly resueltos = computed(
    () => this.alcance().filter((r) => r.estado === 'Resuelto').length,
  );
  protected readonly recientes = computed(() => this.alcance().slice(0, 3));
}
