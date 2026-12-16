import { Component, computed, inject, signal } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Raza } from '../../core/models';
import { NotificationService } from '../../core/services/notification.service';
import { RazaService } from '../../core/services/raza.service';
import { noVacio } from '../../core/validators';
import { ModalComponent } from '../../shared/modal.component';
import { PageHeadingComponent } from '../../shared/page-heading.component';

@Component({
  selector: 'app-breeds',
  imports: [ReactiveFormsModule, ModalComponent, PageHeadingComponent],
  templateUrl: './breeds.component.html',
  styles: `
    h2 {
      color: var(--heading);
      margin-top: 0;
    }
    .actions {
      display: flex;
      gap: 10px;
      justify-content: flex-end;
    }
    .row-actions {
      display: flex;
      gap: 7px;
    }
  `,
})
export class BreedsComponent {
  protected readonly razas = inject(RazaService);
  private readonly notifications = inject(NotificationService);

  protected readonly dialogOpen = signal(false);
  protected readonly editingId = signal<number | null>(null);
  // Límites de las columnas `nombre` (25) y `descripcion` (100) de la tabla `raza`.
  protected readonly form = inject(NonNullableFormBuilder).group({
    nombre: ['', [Validators.required, noVacio, Validators.maxLength(25)]],
    descripcion: ['', [Validators.required, noVacio, Validators.maxLength(100)]],
  });

  private readonly status = toSignal(this.form.statusChanges, { initialValue: this.form.status });
  protected readonly valid = computed(() => this.status() === 'VALID');

  protected openEditor(raza?: Raza): void {
    this.editingId.set(raza?.id ?? null);
    this.form.reset({ nombre: raza?.nombre ?? '', descripcion: raza?.descripcion ?? '' });
    this.dialogOpen.set(true);
  }

  protected save(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    const { nombre, descripcion } = this.form.getRawValue();
    const isNew = this.editingId() === null;
    const result = this.razas.guardar(this.editingId(), nombre, descripcion);
    if (!result.ok) {
      this.notifications.error(result.error);
      return;
    }
    this.dialogOpen.set(false);
    this.notifications.success(
      isNew ? 'Raza agregada correctamente.' : 'Raza actualizada correctamente.',
    );
  }

  protected remove(raza: Raza): void {
    if (!window.confirm(`¿Deseas eliminar la raza ${raza.nombre}?`)) return;
    const result = this.razas.eliminar(raza.id);
    if (result.ok) this.notifications.success('Raza eliminada correctamente.');
    else this.notifications.error(result.error);
  }
}
