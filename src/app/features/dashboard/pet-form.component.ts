import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { BreedService } from '../../core/services/breed.service';
import { NotificationService } from '../../core/services/notification.service';
import { PetService } from '../../core/services/pet.service';
import { ImageFieldComponent } from '../../shared/image-field.component';
import { PageHeadingComponent } from '../../shared/page-heading.component';

@Component({
  selector: 'app-pet-form',
  imports: [ReactiveFormsModule, ImageFieldComponent, PageHeadingComponent],
  template: `
    <app-page-heading
      title="Registrar mascota"
      subtitle="Ingresa los datos de tu mascota y agrega una fotografía si lo deseas."
    />
    <form class="form-card" [formGroup]="form" (ngSubmit)="submit()">
      <label class="field">
        <span>Nombre</span>
        <input type="text" formControlName="name" placeholder="Nombre de la mascota" />
      </label>
      <label class="field">
        <span>Raza</span>
        <select formControlName="breed">
          <option value="">Selecciona una raza</option>
          @for (b of breeds.breeds(); track b.id) {
            <option [value]="b.name">{{ b.name }}</option>
          }
        </select>
      </label>
      <label class="field">
        <span>Color principal</span>
        <input type="text" formControlName="color" placeholder="Color" />
      </label>
      <app-image-field label="Fotografía de la mascota" formControlName="photo" />
      <button type="submit" class="btn btn-green">Guardar mascota</button>
    </form>
  `,
})
export class PetFormComponent {
  private readonly pets = inject(PetService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  protected readonly breeds = inject(BreedService);

  protected readonly form = inject(NonNullableFormBuilder).group({
    name: '',
    breed: '',
    color: '',
    photo: '',
  });

  protected async submit(): Promise<void> {
    this.pets.add(this.form.getRawValue());
    await this.router.navigateByUrl('/panel/mascotas');
    this.notifications.success('Mascota registrada correctamente.');
  }
}
