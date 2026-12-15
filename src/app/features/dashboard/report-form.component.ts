import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { PetService } from '../../core/services/pet.service';
import { ReportService } from '../../core/services/report.service';
import { todayIso } from '../../core/utils';
import { PageHeadingComponent } from '../../shared/page-heading.component';

@Component({
  selector: 'app-report-form',
  imports: [ReactiveFormsModule, PageHeadingComponent],
  template: `
    <app-page-heading
      title="Crear reporte de extravío"
      subtitle="Selecciona una de tus mascotas registradas e indica dónde y cuándo se extravió."
    />
    <form class="form-card" [formGroup]="form" (ngSubmit)="submit()">
      <label class="field">
        <span>Mascota</span>
        <select formControlName="petId">
          <option [ngValue]="null">Selecciona una mascota</option>
          @for (pet of pets.pets(); track pet.id) {
            <option [ngValue]="pet.id">{{ pet.name }} · {{ pet.breed }}</option>
          }
        </select>
      </label>
      @if (selectedPet()?.photo; as photo) {
        <img class="preview pet-preview" [src]="photo" [alt]="selectedPet()?.name" />
      }
      <label class="field">
        <span>Última ubicación conocida</span>
        <input type="text" formControlName="place" placeholder="Alcaldía o colonia" />
      </label>
      <label class="field">
        <span>Fecha de extravío</span>
        <input type="date" formControlName="date" [max]="today" />
      </label>
      <button type="submit" class="btn btn-orange" [disabled]="form.controls.petId.invalid">
        Registrar reporte
      </button>
      @if (!pets.pets().length) {
        <p class="hint-error">Primero debes registrar una mascota en «Registrar mascota».</p>
      }
    </form>
  `,
  styles: `
    .pet-preview {
      margin: 0 0 16px;
      display: block;
    }
  `,
})
export class ReportFormComponent {
  private readonly auth = inject(AuthService);
  private readonly reports = inject(ReportService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);
  protected readonly pets = inject(PetService);

  protected readonly today = todayIso();
  protected readonly form = inject(NonNullableFormBuilder).group({
    petId: [null as number | null, Validators.required],
    place: '',
    date: '',
  });

  private readonly petId = toSignal(this.form.controls.petId.valueChanges, { initialValue: null });
  protected readonly selectedPet = computed(() => {
    const id = this.petId();
    return id === null ? undefined : this.pets.byId(id);
  });

  protected async submit(): Promise<void> {
    const { petId, place, date } = this.form.getRawValue();
    const result = this.reports.create({ petId: petId ?? 0, place, date }, this.auth.username());
    if (!result.ok) {
      this.notifications.error(result.error);
      return;
    }
    await this.router.navigateByUrl('/panel/reportes');
    this.notifications.success('Reporte registrado correctamente.');
  }
}
