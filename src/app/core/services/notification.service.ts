import { Injectable, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { NavigationStart, Router } from '@angular/router';
import { filter } from 'rxjs';

export interface Notice {
  text: string;
  kind: 'success' | 'error';
}

/** Mensaje global (éxito o error) que se descarta al navegar a otra pantalla. */
@Injectable({ providedIn: 'root' })
export class NotificationService {
  readonly notice = signal<Notice | null>(null);

  constructor() {
    inject(Router)
      .events.pipe(
        filter((e) => e instanceof NavigationStart),
        takeUntilDestroyed(),
      )
      .subscribe(() => this.clear());
  }

  success(text: string): void {
    this.notice.set({ text, kind: 'success' });
  }

  error(text: string): void {
    this.notice.set({ text, kind: 'error' });
  }

  clear(): void {
    this.notice.set(null);
  }
}
