import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Foto, Ubicacion } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { ReporteService } from '../../core/services/reporte.service';
import { formatFolio, nowLocalIso } from '../../core/utils';
import { ImagesFieldComponent } from '../../shared/images-field.component';
import { LocationFieldComponent } from '../../shared/location-field.component';
import { PageHeadingComponent } from '../../shared/page-heading.component';

/**
 * Formulario de avistamiento. Se usa en dos rutas:
 * /avistamiento (público, sin sesión) y /panel/avistamiento (dentro del panel).
 */
@Component({
  selector: 'app-sighting-page',
  imports: [
    ReactiveFormsModule,
    NgTemplateOutlet,
    RouterLink,
    ImagesFieldComponent,
    LocationFieldComponent,
    PageHeadingComponent,
  ],
  templateUrl: './sighting-page.component.html',
  styles: `
    .public {
      max-width: 650px;
      width: 100%;
      margin: 40px auto;
      padding: 0 20px;
    }
    .card {
      padding: 28px;
      border-radius: 14px;
    }
    .submit-public {
      padding: 12px;
    }
  `,
})
export class SightingPageComponent {
  private readonly auth = inject(AuthService);
  private readonly reportes = inject(ReporteService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly now = nowLocalIso();
  protected readonly isMember = this.auth.isLoggedIn;

  // Límites de longitud de las columnas de la tabla `avistamiento`. Los datos de contacto son opcionales.
  protected readonly form = this.fb.group({
    folio: ['', Validators.required],
    fecha: [nowLocalIso(), Validators.required],
    lugar: this.fb.control<Ubicacion | null>(null, Validators.required),
    nombre: ['', Validators.maxLength(50)],
    apellidoPaterno: ['', Validators.maxLength(50)],
    apellidoMaterno: ['', Validators.maxLength(50)],
    telefono: ['', Validators.maxLength(20)],
    email: ['', [Validators.email, Validators.maxLength(255)]],
    direccion: ['', Validators.maxLength(255)],
    observaciones: ['', Validators.maxLength(500)],
    fotos: this.fb.control<Foto[]>([]),
  });

  private readonly folio = toSignal(this.form.controls.folio.valueChanges, { initialValue: '' });
  private readonly status = toSignal(this.form.statusChanges, { initialValue: this.form.status });
  private readonly folioActivo = computed(
    () => this.reportes.porFolio(this.folio())?.estado === 'Activo',
  );
  /** Solo se puede enviar con un folio de reporte activo y el formulario completo. */
  protected readonly puedeEnviar = computed(() => this.folioActivo() && this.status() === 'VALID');
  protected readonly mostrarAyudaFolio = computed(
    () => this.folio().trim() !== '' && !this.folioActivo(),
  );

  protected async submit(): Promise<void> {
    const { folio, lugar, ...datos } = this.form.getRawValue();
    const result = this.reportes.agregarAvistamiento(folio, {
      ...datos,
      lugar: lugar!.punto,
      direccionLugar: lugar!.direccion,
    });
    if (!result.ok) {
      this.notifications.error(result.error);
      return;
    }
    this.form.reset({ fecha: nowLocalIso() });
    if (this.isMember()) await this.router.navigateByUrl('/panel/reportes');
    this.notifications.success(
      `¡El avistamiento se agregó correctamente al reporte ${formatFolio(result.value)}!`,
    );
  }
}
