import { Component, inject, signal } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Breed } from '../../core/models';
import { BreedService } from '../../core/services/breed.service';
import { NotificationService } from '../../core/services/notification.service';
import { ModalComponent } from '../../shared/modal.component';
import { PageHeadingComponent } from '../../shared/page-heading.component';

@Component({
  selector: 'app-breeds',
  imports: [ReactiveFormsModule, ModalComponent, PageHeadingComponent],
  templateUrl: './breeds.component.html',
  styles: `
    h2 {
      color: var(--navy);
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
  protected readonly breeds = inject(BreedService);
  private readonly notifications = inject(NotificationService);

  protected readonly dialogOpen = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly formError = signal('');
  protected readonly form = inject(NonNullableFormBuilder).group({
    name: ['', Validators.required],
    description: '',
  });

  protected openEditor(breed?: Breed): void {
    this.editingId.set(breed?.id ?? null);
    this.form.reset({ name: breed?.name ?? '', description: breed?.description ?? '' });
    this.formError.set('');
    this.dialogOpen.set(true);
  }

  protected save(): void {
    const { name, description } = this.form.getRawValue();
    const isNew = this.editingId() === null;
    const result = this.breeds.save(this.editingId(), name, description);
    if (!result.ok) {
      this.formError.set(result.error);
      return;
    }
    this.dialogOpen.set(false);
    this.notifications.success(
      isNew ? 'Raza agregada correctamente.' : 'Raza actualizada correctamente.',
    );
  }

  protected remove(breed: Breed): void {
    if (!window.confirm(`¿Deseas eliminar la raza ${breed.name}?`)) return;
    this.breeds.remove(breed.id);
    this.notifications.success('Raza eliminada correctamente.');
  }
}
