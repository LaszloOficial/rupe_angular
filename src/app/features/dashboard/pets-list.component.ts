import { DatePipe } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { Mascota } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { MascotaService } from '../../core/services/mascota.service';
import { RazaService } from '../../core/services/raza.service';
import { ReporteService } from '../../core/services/reporte.service';
import { PageHeadingComponent } from '../../shared/page-heading.component';

@Component({
  selector: 'app-pets-list',
  imports: [RouterLink, DatePipe, PageHeadingComponent],
  templateUrl: './pets-list.component.html',
  styles: `
    .thumb {
      width: 75px;
      height: 60px;
      object-fit: cover;
      border-radius: 6px;
    }
  `,
})
export class PetsListComponent {
  private readonly auth = inject(AuthService);
  private readonly mascotas = inject(MascotaService);
  private readonly razas = inject(RazaService);
  private readonly reportes = inject(ReporteService);

  protected readonly misMascotas = computed(() =>
    this.mascotas.deUsuario(this.auth.userId() ?? -1),
  );

  protected razaDe(m: Mascota): string {
    return this.razas.byId(m.razaId)?.nombre ?? '—';
  }
  protected colores(m: Mascota): string {
    return [m.colorPrincipal, m.colorSecundario].filter(Boolean).join(' y ');
  }
  /** Una mascota está extraviada mientras tenga un reporte activo. */
  protected estadoDe(m: Mascota): string {
    return this.reportes.activos().some((r) => r.mascotaId === m.id) ? 'Extraviado' : 'En casa';
  }
}
