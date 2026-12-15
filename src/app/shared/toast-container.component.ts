import { Component, inject } from '@angular/core';
import { NotificationService } from '../core/services/notification.service';

/** Pila de notificaciones emergentes, fija en la esquina superior derecha. */
@Component({
  selector: 'app-toast-container',
  templateUrl: './toast-container.component.html',
  styleUrl: './toast-container.component.css',
})
export class ToastContainerComponent {
  protected readonly notifications = inject(NotificationService);
}
