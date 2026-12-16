import { Component, computed, inject } from '@angular/core';
import { ReporteService } from '../../core/services/reporte.service';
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
        [value]="reportes.reportes().length"
        detail="Total de reportes"
      />
      <app-stat-card label="Reportes resueltos" [value]="resueltos()" detail="Casos concluidos" />
      <app-stat-card
        label="Avistamientos"
        [value]="reportes.totalAvistamientos()"
        detail="Avistamientos registrados"
      />
    </div>
  `,
})
export class StatsComponent {
  protected readonly reportes = inject(ReporteService);
  protected readonly resueltos = computed(
    () => this.reportes.reportes().filter((r) => r.estado === 'Resuelto').length,
  );
}
