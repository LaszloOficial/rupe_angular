import { Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Foto, SEXOS, Sexo } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { MascotaService } from '../../core/services/mascota.service';
import { NotificationService } from '../../core/services/notification.service';
import { RazaService } from '../../core/services/raza.service';
import { ReporteService } from '../../core/services/reporte.service';
import { formatFolio, todayIso } from '../../core/utils';
import { noVacio } from '../../core/validators';
import { ImagesFieldComponent } from '../../shared/images-field.component';
import { PageHeadingComponent } from '../../shared/page-heading.component';
import { ReportFieldsComponent, crearGrupoReporte } from '../../shared/report-fields.component';

@Component({
  selector: 'app-pet-form',
  imports: [ReactiveFormsModule, ImagesFieldComponent, PageHeadingComponent, ReportFieldsComponent],
  templateUrl: './pet-form.component.html',
  styles: `
    .report-section {
      margin: 8px 0 16px;
      padding-top: 18px;
      border-top: 1px solid var(--border);
    }
    h3 {
      margin: 0 0 14px;
      color: var(--heading);
      font-size: 17px;
    }
    .switch-hint {
      margin: 6px 0 16px 56px;
    }
  `,
})
export class PetFormComponent {
  private readonly auth = inject(AuthService);
  private readonly mascotas = inject(MascotaService);
  private readonly reportes = inject(ReporteService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);
  protected readonly razas = inject(RazaService).razas;

  protected readonly sexos = SEXOS;
  protected readonly today = todayIso();
  // Los límites de longitud son los de las columnas de la tabla `mascota`.
  protected readonly form = this.fb.group({
    nombre: ['', [Validators.required, noVacio, Validators.maxLength(30)]],
    sexo: this.fb.control<Sexo | null>(null, Validators.required),
    fechaNacimiento: ['', Validators.required],
    razaId: this.fb.control<number | null>(null, Validators.required),
    colorPrincipal: ['', [Validators.required, noVacio, Validators.maxLength(30)]],
    colorSecundario: ['', Validators.maxLength(30)],
    descripcion: ['', Validators.maxLength(500)],
    fotos: this.fb.control<Foto[]>([]),
    extraviada: false,
    reporte: crearGrupoReporte(this.fb),
  });

  private readonly status = toSignal(this.form.statusChanges, { initialValue: this.form.status });
  protected readonly valid = computed(() => this.status() === 'VALID');
  protected readonly extraviada = toSignal(this.form.controls.extraviada.valueChanges, {
    initialValue: false,
  });

  constructor() {
    // Los campos del reporte solo cuentan (y se validan) cuando la mascota está extraviada.
    this.form.controls.reporte.disable();
    this.form.controls.extraviada.valueChanges
      .pipe(takeUntilDestroyed())
      .subscribe((extraviada) => {
        if (extraviada) this.form.controls.reporte.enable();
        else this.form.controls.reporte.disable();
      });
  }

  protected async submit(): Promise<void> {
    const usuarioId = this.auth.userId();
    if (this.form.invalid || usuarioId === null) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const reporte = v.extraviada
      ? {
          fechaVistoUltimaVez: v.reporte.fechaVistoUltimaVez,
          lugarVistoUltimaVez: v.reporte.lugar!.punto,
          direccionVistoUltimaVez: v.reporte.lugar!.direccion,
          recompensa: v.reporte.recompensa,
        }
      : null;

    // Se valida el reporte antes de crear nada, para no dejar la mascota registrada sin su reporte.
    const error = reporte && this.reportes.validar(reporte);
    if (error) {
      this.notifications.error(error);
      return;
    }

    const mascota = this.mascotas.agregar(
      {
        nombre: v.nombre,
        sexo: v.sexo!,
        fechaNacimiento: v.fechaNacimiento,
        razaId: v.razaId!,
        colorPrincipal: v.colorPrincipal,
        colorSecundario: v.colorSecundario,
        descripcion: v.descripcion,
        fotos: v.fotos,
      },
      usuarioId,
    );
    const creado = reporte ? this.reportes.crear({ ...reporte, mascotaId: mascota.id }) : null;

    if (creado?.ok) {
      await this.router.navigateByUrl('/panel/reportes');
      this.notifications.success(
        `Mascota registrada y reporte ${formatFolio(creado.value.id)} creado correctamente.`,
      );
      return;
    }
    await this.router.navigateByUrl('/panel/mascotas');
    if (creado)
      this.notifications.error(
        `La mascota se registró, pero no se pudo crear el reporte: ${creado.error}`,
      );
    else this.notifications.success('Mascota registrada correctamente.');
  }
}
