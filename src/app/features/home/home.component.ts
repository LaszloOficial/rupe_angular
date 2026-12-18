import { DatePipe, DecimalPipe } from '@angular/common';
import { Component, inject } from '@angular/core';
import { Reporte } from '../../core/models';
import { MascotaService } from '../../core/services/mascota.service';
import { ReporteService } from '../../core/services/reporte.service';
import { FolioPipe } from '../../shared/folio.pipe';
import { MiniMapComponent } from '../../shared/mini-map.component';
import { SightingsListComponent } from '../../shared/sightings-list.component';

@Component({
  selector: 'app-home',
  imports: [DatePipe, DecimalPipe, FolioPipe, MiniMapComponent, SightingsListComponent],
  templateUrl: './home.component.html',
  styleUrl: './home.component.css',
})
export class HomeComponent {
  private readonly mascotas = inject(MascotaService);
  protected readonly extraviados = inject(ReporteService).activos;

  protected mascotaDe(reporte: Reporte) {
    return this.mascotas.byId(reporte.mascotaId);
  }
}
