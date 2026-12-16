import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { Foto, SEXOS, Sexo } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { MascotaService } from '../../core/services/mascota.service';
import { NotificationService } from '../../core/services/notification.service';
import { RazaService } from '../../core/services/raza.service';
import { todayIso } from '../../core/utils';
import { noVacio } from '../../core/validators';
import { ImagesFieldComponent } from '../../shared/images-field.component';
import { PageHeadingComponent } from '../../shared/page-heading.component';

@Component({
  selector: 'app-pet-form',
  imports: [ReactiveFormsModule, ImagesFieldComponent, PageHeadingComponent],
  templateUrl: './pet-form.component.html',
})
export class PetFormComponent {
  private readonly auth = inject(AuthService);
  private readonly mascotas = inject(MascotaService);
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
  });

  private readonly status = toSignal(this.form.statusChanges, { initialValue: this.form.status });
  protected readonly valid = computed(() => this.status() === 'VALID');

  protected async submit(): Promise<void> {
    const usuarioId = this.auth.userId();
    if (this.form.invalid || usuarioId === null) {
      this.form.markAllAsTouched();
      return;
    }
    const v = this.form.getRawValue();
    this.mascotas.agregar({ ...v, sexo: v.sexo!, razaId: v.razaId! }, usuarioId);
    await this.router.navigateByUrl('/panel/mascotas');
    this.notifications.success('Mascota registrada correctamente.');
  }
}
