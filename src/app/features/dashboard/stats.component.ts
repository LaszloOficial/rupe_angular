import { Component, computed, inject } from '@angular/core';
import { ReportService } from '../../core/services/report.service';
import { PageHeadingComponent } from '../../shared/page-heading.component';
import { StatCardComponent } from '../../shared/stat-card.component';

@Component({
  selector: 'app-stats',
  imports: [PageHeadingComponent, StatCardComponent],
  template: `
    <app-page-heading title="Estadísticas" subtitle="Indicadores generales del sistema RUPE." />
    <div class="stat-grid">
      <app-stat-card
        label="Reportes registrados"
        [value]="reports.reports().length"
        detail="Total de reportes"
      />
      <app-stat-card label="Reportes resueltos" [value]="resolved()" detail="Casos concluidos" />
      <app-stat-card
        label="Avistamientos"
        [value]="reports.sightingCount()"
        detail="Avistamientos registrados"
      />
    </div>
  `,
})
export class StatsComponent {
  protected readonly reports = inject(ReportService);
  protected readonly resolved = computed(
    () => this.reports.reports().filter((r) => r.status === 'Resuelto').length,
  );
}
