import { Component, input } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { Ubicacion } from '../core/models';
import { nowLocalIso } from '../core/utils';
import { LocationFieldComponent } from './location-field.component';

/** Controles de un reporte de extravío: fecha y hora, lugar (en el mapa) y recompensa opcional. */
export function crearGrupoReporte(fb: NonNullableFormBuilder) {
  return fb.group({
    fechaVistoUltimaVez: ['', Validators.required],
    lugar: fb.control<Ubicacion | null>(null, Validators.required),
    recompensa: fb.control<number | null>(null, [
      Validators.min(0),
      Validators.max(4294967295), // INT UNSIGNED
      Validators.pattern(/^\d+$/),
    ]),
  });
}
export type GrupoReporte = ReturnType<typeof crearGrupoReporte>;

/** Campos del reporte, compartidos por «Crear reporte» y «Registrar mascota» (cuando está extraviada). */
@Component({
  selector: 'app-report-fields',
  imports: [ReactiveFormsModule, LocationFieldComponent],
  template: `
    <ng-container [formGroup]="group()">
      <label class="field">
        <span>Fecha y hora en que se vio por última vez *</span>
        <input type="datetime-local" formControlName="fechaVistoUltimaVez" [max]="now" />
      </label>
      <app-location-field
        color="rojo"
        label="Lugar donde se vio por última vez *"
        formControlName="lugar"
      />
      <label class="field">
        <span>Recompensa (opcional)</span>
        <input type="number" min="0" step="1" formControlName="recompensa" placeholder="Monto" />
      </label>
    </ng-container>
  `,
})
export class ReportFieldsComponent {
  readonly group = input.required<GrupoReporte>();
  protected readonly now = nowLocalIso();
}
