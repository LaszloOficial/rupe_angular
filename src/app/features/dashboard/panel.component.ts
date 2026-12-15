import { Component, computed, inject } from '@angular/core';
import { AuthService } from '../../core/services/auth.service';
import { PetService } from '../../core/services/pet.service';
import { ReportService } from '../../core/services/report.service';
import { PageHeadingComponent } from '../../shared/page-heading.component';
import { SightingsListComponent } from '../../shared/sightings-list.component';
import { StatCardComponent } from '../../shared/stat-card.component';

@Component({
  selector: 'app-panel',
  imports: [PageHeadingComponent, StatCardComponent, SightingsListComponent],
  template: `
    <app-page-heading
      [title]="'Panel de ' + auth.role()"
      subtitle="Bienvenido a RUPE. Consulta las opciones disponibles."
    />

    <div class="stat-grid">
      @if (isTutor()) {
        <app-stat-card
          label="Mis mascotas"
          [value]="pets.pets().length"
          detail="Mascotas registradas"
        />
        <app-stat-card label="Mis reportes" [value]="activeCount()" detail="Reportes activos" />
        <app-stat-card
          label="Reportes resueltos"
          [value]="resolvedCount()"
          detail="Casos concluidos"
        />
      } @else {
        <app-stat-card label="Usuarios" [value]="demoUsers" detail="Registros de demostración" />
        <app-stat-card label="Mascotas" [value]="demoPets" detail="Registradas en RUPE" />
        <app-stat-card
          label="Reportes activos"
          [value]="activeCount()"
          detail="Casos en seguimiento"
        />
        <app-stat-card
          label="Avistamientos"
          [value]="reports.sightingCount()"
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
            <th>Ubicación</th>
            <th>Estado</th>
            <th>Avistamientos</th>
          </tr>
        </thead>
        <tbody>
          @for (r of recent(); track r.id) {
            <tr>
              <td>{{ r.id }}</td>
              <td>{{ r.pet }}</td>
              <td>{{ r.place }}</td>
              <td>{{ r.status }}</td>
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
  protected readonly pets = inject(PetService);
  protected readonly reports = inject(ReportService);

  // Cifras ilustrativas del prototipo, hasta que existan datos reales del backend.
  protected readonly demoUsers = 125;
  protected readonly demoPets = 86;

  protected readonly isTutor = computed(() => this.auth.role() === 'Tutor');
  private readonly scoped = computed(() =>
    this.isTutor() ? this.reports.forUser(this.auth.username()) : this.reports.reports(),
  );
  protected readonly activeCount = computed(
    () => this.scoped().filter((r) => r.status === 'Activo').length,
  );
  protected readonly resolvedCount = computed(
    () => this.scoped().filter((r) => r.status === 'Resuelto').length,
  );
  protected readonly recent = computed(() => this.scoped().slice(0, 3));
}
