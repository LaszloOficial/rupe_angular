import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import {
  NonNullableFormBuilder,
  ReactiveFormsModule,
  ValidatorFn,
  Validators,
} from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Foto, Reporte, Ubicacion } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { MascotaService } from '../../core/services/mascota.service';
import { NotificationService } from '../../core/services/notification.service';
import { ReporteService } from '../../core/services/reporte.service';
import { formatFecha, formatFolio, nowLocalIso } from '../../core/utils';
import { ImagesFieldComponent } from '../../shared/images-field.component';
import { LocationFieldComponent } from '../../shared/location-field.component';
import { PageHeadingComponent } from '../../shared/page-heading.component';
import { ReportComboComponent } from '../../shared/report-combo.component';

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
    ReportComboComponent,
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
    .switch-hint {
      margin: 6px 0 16px 56px;
    }
  `,
})
export class SightingPageComponent {
  private readonly auth = inject(AuthService);
  private readonly reportes = inject(ReporteService);
  private readonly mascotas = inject(MascotaService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly isMember = this.auth.isLoggedIn;

  /** La fecha del avistamiento debe estar entre la del reporte elegido y la fecha y hora actual. */
  private readonly rangoFecha: ValidatorFn = (control) => {
    const fecha = control.value as string;
    if (!fecha) return null;
    if (fecha > nowLocalIso()) return { futura: true };
    const folio = (control.parent?.get('folio')?.value as string | undefined) ?? '';
    const minimo = this.reportes.porFolio(folio)?.fechaVistoUltimaVez;
    return minimo && fecha < minimo ? { anterior: true } : null;
  };

  // Límites de longitud de las columnas de la tabla `avistamiento`. Los datos de contacto son opcionales.
  protected readonly form = this.fb.group({
    folio: ['', Validators.required],
    fecha: [nowLocalIso(), [Validators.required, this.rangoFecha]],
    lugar: this.fb.control<Ubicacion | null>(null, Validators.required),
    observaciones: ['', Validators.maxLength(500)],
    fotos: this.fb.control<Foto[]>([]),
    dejarDatos: false,
    // Datos personales (opcionales): solo cuentan, y solo se guardan, cuando `dejarDatos` está activo.
    contacto: this.fb.group({
      nombre: ['', Validators.maxLength(50)],
      apellidoPaterno: ['', Validators.maxLength(50)],
      apellidoMaterno: ['', Validators.maxLength(50)],
      telefono: ['', Validators.maxLength(20)],
      email: ['', [Validators.email, Validators.maxLength(255)]],
      direccion: ['', Validators.maxLength(255)],
    }),
  });

  private readonly folio = toSignal(this.form.controls.folio.valueChanges, { initialValue: '' });
  private readonly status = toSignal(this.form.statusChanges, { initialValue: this.form.status });
  protected readonly dejarDatos = toSignal(this.form.controls.dejarDatos.valueChanges, {
    initialValue: false,
  });
  protected readonly folioActivo = computed(
    () => this.reportes.porFolio(this.folio())?.estado === 'Activo',
  );
  /** Solo se puede enviar con un folio de reporte activo y el formulario completo. */
  protected readonly puedeEnviar = computed(() => this.folioActivo() && this.status() === 'VALID');
  /** Reportes para el combo: los activos primero y luego los inactivos (se ven, pero no admiten avistamientos). */
  protected readonly opciones = computed(() =>
    this.reportes.reportes().map((r) => ({
      folio: formatFolio(r.id),
      mascota: this.mascotas.byId(r.mascotaId)?.nombre ?? 'Sin nombre',
      estado: r.estado,
      activo: r.estado === 'Activo',
    })),
  );
  protected readonly seleccionado = computed(() => this.reportes.porFolio(this.folio()));

  private readonly fechaValor = toSignal(this.form.controls.fecha.valueChanges, {
    initialValue: this.form.controls.fecha.value,
  });
  /** Límite inferior de la fecha: la fecha del reporte elegido ('' si todavía no se elige). */
  protected readonly minFecha = computed(() => this.seleccionado()?.fechaVistoUltimaVez ?? '');
  protected readonly ayudaFecha = computed(() =>
    this.minFecha()
      ? `Entre ${formatFecha(this.minFecha())} (fecha del reporte) y la fecha y hora actual.`
      : 'Debe estar entre la fecha del reporte (elígelo arriba) y la fecha y hora actual.',
  );
  protected readonly errorFecha = computed(() => {
    const fecha = this.fechaValor();
    if (!fecha) return '';
    if (fecha > nowLocalIso())
      return 'La fecha y hora no pueden ser posteriores a la fecha y hora actual.';
    const minimo = this.minFecha();
    return minimo && fecha < minimo
      ? `La fecha y hora no pueden ser anteriores a las del reporte (${formatFecha(minimo)}).`
      : '';
  });

  /** Último reporte elegido (no vacío): sirve para saber cuándo la persona cambia de reporte. */
  private ultimoFolio = '';

  /** Texto de la etiqueta del punto rojo: incluye la fecha y hora en que se vio por última vez. */
  protected readonly etiquetaReferencia = computed(() => {
    const reporte = this.seleccionado();
    return reporte
      ? `Último lugar visto · ${formatFecha(reporte.fechaVistoUltimaVez)}`
      : 'Último lugar visto';
  });

  constructor() {
    this.form.controls.contacto.disable();
    this.form.controls.dejarDatos.valueChanges.pipe(takeUntilDestroyed()).subscribe((dejar) => {
      if (dejar) {
        this.form.controls.contacto.enable();
      } else {
        this.form.controls.contacto.reset(); // lo escrito se descarta al apagar el interruptor
        this.form.controls.contacto.disable();
      }
    });
    this.form.controls.folio.valueChanges.pipe(takeUntilDestroyed()).subscribe((folio) => {
      // El punto azul es el lugar de un avistamiento de ESE reporte: al cambiar de reporte se quita (con su dirección).
      if (folio && folio !== this.ultimoFolio) {
        if (this.ultimoFolio) this.form.controls.lugar.setValue(null);
        this.ultimoFolio = folio;
      }
      // Al cambiar de reporte cambia el límite inferior de la fecha: se vuelve a validar.
      this.form.controls.fecha.updateValueAndValidity();
      // Un reporte que no está activo no admite avistamientos: se avisa y no se muestra el resto del formulario.
      const reporte = this.reportes.porFolio(folio);
      if (reporte && reporte.estado !== 'Activo')
        this.notifications.error(this.mensajeInactivo(reporte));
    });
  }

  private mensajeInactivo(reporte: Reporte): string {
    return `El reporte ${formatFolio(reporte.id)} está ${reporte.estado.toLowerCase()}: solo se pueden registrar avistamientos en reportes activos.`;
  }

  /** Fecha y hora actuales, que se evalúan al dibujar el formulario (límite superior del calendario). */
  protected ahora(): string {
    return nowLocalIso();
  }

  /** Al terminar de editar, una fecha fuera del rango se ajusta al límite más cercano. */
  protected ajustarFecha(): void {
    const fecha = this.form.controls.fecha.value;
    if (!fecha) return;
    const maximo = nowLocalIso();
    const minimo = this.minFecha();
    const ajustada = fecha > maximo ? maximo : minimo && fecha < minimo ? minimo : fecha;
    if (ajustada === fecha) return;
    this.form.controls.fecha.setValue(ajustada);
    this.notifications.info(
      `La fecha y hora se ajustaron al límite permitido (${formatFecha(ajustada)}).`,
    );
  }

  protected async submit(): Promise<void> {
    if (!this.puedeEnviar()) {
      this.form.markAllAsTouched();
      return;
    }
    const { folio, lugar, dejarDatos, contacto, ...datos } = this.form.getRawValue();
    const sinDatos = {
      nombre: null,
      apellidoPaterno: null,
      apellidoMaterno: null,
      telefono: null,
      email: null,
      direccion: null,
    };
    const result = this.reportes.agregarAvistamiento(folio, {
      ...datos,
      ...(dejarDatos ? contacto : sinDatos),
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
