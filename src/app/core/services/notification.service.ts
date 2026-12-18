import { Injectable, signal } from '@angular/core';

export type NoticeKind = 'neutral' | 'info' | 'success' | 'warning' | 'error';

export interface Toast {
  id: number;
  text: string;
  kind: NoticeKind;
  /** true mientras se reproduce la animación de salida (antes de quitarlo de la lista). */
  leaving?: boolean;
}

/** Milisegundos antes de cerrarse solos; los avisos importantes se quedan más tiempo. */
const DURATION_MS: Record<NoticeKind, number> = {
  neutral: 5000,
  info: 5000,
  success: 5000,
  warning: 7000,
  error: 9000,
};
const MAX_VISIBLE = 5;
const MIN_READ_MS = 1500;
/** Duración de la animación de salida; debe coincidir con toast-container.component.css. */
export const EXIT_MS = 300;

interface Timer {
  handle?: ReturnType<typeof setTimeout>;
  remaining: number;
  startedAt: number;
}

/** Notificaciones emergentes (toasts) globales; se muestran con ToastContainerComponent. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  readonly toasts = signal<Toast[]>([]);

  private nextId = 1;
  private readonly timers = new Map<number, Timer>();

  neutral(text: string): void {
    this.show(text, 'neutral');
  }
  info(text: string): void {
    this.show(text, 'info');
  }
  success(text: string): void {
    this.show(text, 'success');
  }
  warning(text: string): void {
    this.show(text, 'warning');
  }
  error(text: string): void {
    this.show(text, 'error');
  }

  /** Inicia la animación de salida y, al terminar, quita el aviso. */
  dismiss(id: number): void {
    const toast = this.toasts().find((t) => t.id === id);
    if (!toast || toast.leaving) return;
    const timer = this.timers.get(id);
    if (timer?.handle) clearTimeout(timer.handle);
    this.timers.delete(id);
    this.toasts.update((list) => list.map((t) => (t.id === id ? { ...t, leaving: true } : t)));
    setTimeout(() => this.toasts.update((list) => list.filter((t) => t.id !== id)), EXIT_MS);
  }

  /** Detiene el cierre automático mientras la persona lee (cursor o foco encima). */
  pause(id: number): void {
    const timer = this.timers.get(id);
    if (!timer?.handle) return;
    clearTimeout(timer.handle);
    timer.handle = undefined;
    timer.remaining -= Date.now() - timer.startedAt;
  }

  resume(id: number): void {
    const timer = this.timers.get(id);
    if (timer && !timer.handle) this.start(id, Math.max(timer.remaining, MIN_READ_MS));
  }

  private show(text: string, kind: NoticeKind): void {
    const toast: Toast = { id: this.nextId++, text, kind };
    this.toasts.update((list) => [...list, toast]);
    // Se apilan todos los avisos (incluso repetidos); si hay demasiados, los más antiguos salen primero.
    const activos = this.toasts().filter((t) => !t.leaving);
    activos.slice(0, Math.max(0, activos.length - MAX_VISIBLE)).forEach((t) => this.dismiss(t.id));
    this.start(toast.id, DURATION_MS[kind]);
  }

  private start(id: number, ms: number): void {
    this.timers.set(id, {
      handle: setTimeout(() => this.dismiss(id), ms),
      remaining: ms,
      startedAt: Date.now(),
    });
  }
}
