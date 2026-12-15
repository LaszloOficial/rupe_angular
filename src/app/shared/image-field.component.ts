import { Component, forwardRef, inject, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { NotificationService } from '../core/services/notification.service';
import { IMAGE_ACCEPT, readImageAsDataUrl } from '../core/utils';

/** Selector de imagen compatible con formularios reactivos; el valor es una URL data: ('' si no hay). */
@Component({
  selector: 'app-image-field',
  providers: [
    { provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => ImageFieldComponent), multi: true },
  ],
  template: `
    <label class="field">
      <span>{{ label() }}</span>
      <input type="file" [accept]="accept" (change)="onFile($event)" />
      @if (value()) {
        <img class="preview" [src]="value()" alt="Vista previa" />
      }
    </label>
  `,
})
export class ImageFieldComponent implements ControlValueAccessor {
  readonly label = input.required<string>();

  protected readonly accept = IMAGE_ACCEPT;
  protected readonly value = signal('');

  private readonly notifications = inject(NotificationService);
  private onChange: (value: string) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: string | null): void {
    this.value.set(value ?? '');
  }
  registerOnChange(fn: (value: string) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  protected async onFile(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    try {
      const url = await readImageAsDataUrl(input.files?.[0]);
      this.value.set(url);
      this.onChange(url);
    } catch (err) {
      input.value = '';
      this.notifications.error(
        err instanceof Error ? err.message : 'No fue posible cargar la imagen.',
      );
    }
    this.onTouched();
  }
}
