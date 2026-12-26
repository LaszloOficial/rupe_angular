import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, computed, inject, signal } from '@angular/core';
import { Reporte } from '../../core/models';
import { MascotaService } from '../../core/services/mascota.service';
import { ReporteService } from '../../core/services/reporte.service';
import { formatFolio } from '../../core/utils';
import { FolioPipe } from '../../shared/folio.pipe';
import { MiniMapComponent } from '../../shared/mini-map.component';
import { PuntoReporte, ReportsMapComponent } from '../../shared/reports-map.component';
import { SightingsListComponent } from '../../shared/sightings-list.component';

@Component({
  selector: 'app-home',
  imports: [
    DatePipe,
    DecimalPipe,
    FolioPipe,
    MiniMapComponent,
    ReportsMapComponent,
    SightingsListComponent,
  ],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {
  private readonly mascotas = inject(MascotaService);
  private readonly activos = inject(ReporteService).activos;

  /** Reportes activos en el orden de su folio (id). Son los del mapa y los del carrusel. */
  protected readonly reportes = computed(() => [...this.activos()].sort((a, b) => a.id - b.id));
  private readonly indice = signal(0);
  /** Posición del reporte que está al frente del carrusel (se ajusta si cambia la cantidad de reportes). */
  protected readonly indiceActual = computed(() =>
    Math.min(this.indice(), Math.max(0, this.reportes().length - 1)),
  );
  protected readonly actual = computed(() => this.reportes()[this.indiceActual()]);
  protected readonly puntos = computed<PuntoReporte[]>(() =>
    this.reportes().map((r) => ({
      id: r.id,
      punto: r.lugarVistoUltimaVez,
      etiqueta: `${formatFolio(r.id)} · ${this.mascotaDe(r)?.nombre ?? 'Sin nombre'}`,
    })),
  );

  private inicioX: number | null = null;
  private arrastro = false;

  protected mascotaDe(reporte: Reporte) {
    return this.mascotas.byId(reporte.mascotaId);
  }

  protected ir(posicion: number): void {
    this.indice.set(Math.max(0, Math.min(posicion, this.reportes().length - 1)));
  }
  protected anterior(): void {
    this.ir(this.indiceActual() - 1);
  }
  protected siguiente(): void {
    this.ir(this.indiceActual() + 1);
  }

  /** Un clic en un punto del mapa trae ese reporte al frente del carrusel. */
  protected irAReporte(id: number): void {
    const posicion = this.reportes().findIndex((r) => r.id === id);
    if (posicion >= 0) this.ir(posicion);
  }

  protected alHacerClicEnTarjeta(posicion: number): void {
    if (!this.arrastro && posicion !== this.indiceActual()) this.ir(posicion);
  }

  // Deslizar con el dedo o el ratón (más de 50 px) cambia de reporte.
  protected alPresionar(evento: PointerEvent): void {
    this.inicioX = evento.clientX;
    this.arrastro = false;
  }
  protected alSoltar(evento: PointerEvent): void {
    if (this.inicioX === null) return;
    const dx = evento.clientX - this.inicioX;
    this.inicioX = null;
    if (Math.abs(dx) <= 50) return;
    this.arrastro = true; // evita que el clic que sigue al arrastre elija otra tarjeta
    setTimeout(() => (this.arrastro = false));
    if (dx < 0) this.siguiente();
    else this.anterior();
  }
}
