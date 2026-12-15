import { Component, inject, input } from '@angular/core';
import { NotificationService } from '../core/services/notification.service';

/** Muestra el mensaje global de NotificationService (banner o texto en línea). */
@Component({
  selector: 'app-flash-message',
  template: `
    @if (notifications.notice(); as notice) {
      <div
        class="banner"
        [class.banner-success]="notice.kind === 'success'"
        [class.banner-error]="notice.kind === 'error'"
        [class.banner-inline]="variant() === 'inline'"
        [attr.role]="notice.kind === 'error' ? 'alert' : 'status'"
      >
        {{ notice.text }}
      </div>
    }
  `,
})
export class FlashMessageComponent {
  readonly variant = input<'banner' | 'inline'>('banner');
  protected readonly notifications = inject(NotificationService);
}
