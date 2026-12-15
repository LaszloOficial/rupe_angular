import { NgTemplateOutlet } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';
import { ReportService } from '../../core/services/report.service';
import { todayIso } from '../../core/utils';
import { FlashMessageComponent } from '../../shared/flash-message.component';
import { ImageFieldComponent } from '../../shared/image-field.component';
import { PageHeadingComponent } from '../../shared/page-heading.component';

const PUBLIC_LABELS = {
  place: 'Alcaldía, colonia o dirección',
  reporter: 'Tu nombre',
  reporterHint: 'Nombre completo',
  phone: 'Teléfono de contacto',
  notes: 'Descripción del avistamiento',
  notesHint: 'Describe dónde y cómo viste al perrito',
};
const MEMBER_LABELS = {
  place: 'Alcaldía o colonia',
  reporter: 'Nombre de quien reporta',
  reporterHint: 'Nombre',
  phone: 'Teléfono',
  notes: 'Observaciones',
  notesHint: 'Describe lo que observaste',
};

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
    FlashMessageComponent,
    ImageFieldComponent,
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
  private readonly reports = inject(ReportService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  protected readonly today = todayIso();
  protected readonly isMember = this.auth.isLoggedIn;
  protected readonly labels = computed(() => (this.isMember() ? MEMBER_LABELS : PUBLIC_LABELS));

  protected readonly form = inject(NonNullableFormBuilder).group({
    report: '',
    date: '',
    place: '',
    reporter: '',
    phone: '',
    email: '',
    notes: '',
    photo: '',
  });

  private readonly folio = toSignal(this.form.controls.report.valueChanges, { initialValue: '' });
  /** Solo se puede enviar si el folio corresponde a un reporte activo. */
  protected readonly isValid = computed(
    () => this.reports.findByFolio(this.folio())?.status === 'Activo',
  );
  protected readonly showFolioHint = computed(() => this.folio().trim() !== '' && !this.isValid());

  protected async submit(): Promise<void> {
    const { report, ...sighting } = this.form.getRawValue();
    const result = this.reports.addSighting(report, sighting);
    if (!result.ok) {
      this.notifications.error(result.error);
      return;
    }
    this.form.reset();
    if (this.isMember()) await this.router.navigateByUrl('/panel/reportes');
    this.notifications.success(
      `¡El avistamiento se agregó correctamente al reporte ${result.value}!`,
    );
  }
}
