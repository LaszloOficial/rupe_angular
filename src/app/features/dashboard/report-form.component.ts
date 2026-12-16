import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Punto } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { MascotaService } from '../../core/services/mascota.service';
import { NotificationService } from '../../core/services/notification.service';
import { ReporteService } from '../../core/services/reporte.service';
import { nowLocalIso } from '../../core/utils';
import { LocationFieldComponent } from '../../shared/location-field.component';
import { PageHeadingComponent } from '../../shared/page-heading.component';

@Component({
  selector: 'app-report-form',
  imports: [ReactiveFormsModule, LocationFieldComponent, PageHeadingComponent],
  templateUrl: './report-form.component.html',
  styles: `
    .pet-preview {
      margin: 0 0 16px;
      display: block;
    }
  `,
})
export class ReportFormComponent {
  private readonly auth = inject(AuthService);
  private readonly mascotas = inject(MascotaService);
  private readonly reportes = inject(ReporteService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  private readonly fb = inject(NonNullableFormBuilder);

  protected readonly now = nowLocalIso();
  protected readonly misMascotas = computed(() =>
    this.mascotas.deUsuario(this.auth.userId() ?? -1),
  );

  protected readonly form = this.fb.group({
    mascotaId: this.fb.control<number | null>(null, Validators.required),
    fechaVistoUltimaVez: ['', Validators.required],
    lugar: this.fb.control<Punto | null>(null, Validators.required),
    recompensa: this.fb.control<number | null>(null, [
      Validators.min(0),
      Validators.max(4294967295),
      Validators.pattern(/^\d+$/),
    ]),
  });

  private readonly status = toSignal(this.form.statusChanges, { initialValue: this.form.status });
  protected readonly valid = computed(() => this.status() === 'VALID');

  private readonly mascotaId = toSignal(this.form.controls.mascotaId.valueChanges, {
    initialValue: null,
  });
  protected readonly fotoSeleccionada = computed(() => {
    const id = this.mascotaId();
    return id === null ? undefined : this.mascotas.byId(id)?.fotos[0]?.src;
  });

  protected async submit(): Promise<void> {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    const result = this.reportes.crear({
      mascotaId: v.mascotaId!,
      fechaVistoUltimaVez: v.fechaVistoUltimaVez,
      lugarVistoUltimaVez: v.lugar!,
      recompensa: v.recompensa,
    });
    if (!result.ok) {
      this.notifications.error(result.error);
      return;
    }
    await this.router.navigateByUrl('/panel/reportes');
    this.notifications.success('Reporte registrado correctamente.');
  }
}
