import { Component, forwardRef, inject, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { Foto } from '../core/models';
import { NotificationService } from '../core/services/notification.service';
import { IMAGE_ACCEPT, readFoto } from '../core/utils';

/** Selector de varias imágenes (tabla `foto`); el valor es la lista de fotos elegidas. */
@Component({
  selector: 'app-images-field',
  providers: [
    {
      provide: NG_VALUE_ACCESSOR,
      useExisting: forwardRef(() => ImagesFieldComponent),
      multi: true,
    },
  ],
  template: `
    <label class="field">
      <span>{{ label() }}</span>
      <input
        type="file"
        multiple
        [accept]="accept"
        [disabled]="fotos().length >= max()"
        (change)="onFiles($event)"
      />
      <small class="muted"
        >Hasta {{ max() }} imágenes (JPEG, PNG, GIF o WebP, máx. 16 MB cada una).</small
      >
    </label>
    @if (fotos().length) {
      <div class="thumbs">
        @for (foto of fotos(); track foto.id) {
          <div class="thumb">
            <img [src]="foto.src" alt="Vista previa" />
            <button type="button" aria-label="Quitar imagen" (click)="quitar(foto.id)">✕</button>
          </div>
        }
      </div>
    }
  `,
  styles: `
    small {
      display: block;
      margin-top: 6px;
      font-size: 12px;
    }
    .thumbs {
      display: flex;
      flex-wrap: wrap;
      gap: 10px;
      margin: -6px 0 16px;
    }
    .thumb {
      position: relative;
    }
    .thumb img {
      width: 96px;
      height: 76px;
      object-fit: cover;
      border-radius: 8px;
      display: block;
    }
    .thumb button {
      position: absolute;
      top: 4px;
      right: 4px;
      width: 24px;
      height: 24px;
      padding: 0;
      border: 0;
      border-radius: 50%;
      background: rgba(0, 0, 0, 0.7);
      color: #fff;
      font-size: 12px;
      cursor: pointer;
    }
  `,
})
export class ImagesFieldComponent implements ControlValueAccessor {
  readonly label = input.required<string>();
  readonly max = input(5);

  protected readonly accept = IMAGE_ACCEPT;
  protected readonly fotos = signal<Foto[]>([]);

  private readonly notifications = inject(NotificationService);
  private onChange: (value: Foto[]) => void = () => {};
  private onTouched: () => void = () => {};

  writeValue(value: Foto[] | null): void {
    this.fotos.set(value ?? []);
  }
  registerOnChange(fn: (value: Foto[]) => void): void {
    this.onChange = fn;
  }
  registerOnTouched(fn: () => void): void {
    this.onTouched = fn;
  }

  protected async onFiles(event: Event): Promise<void> {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files ?? []);
    input.value = '';
    for (const file of files) {
      if (this.fotos().length >= this.max()) {
        this.notifications.error(`Solo puedes agregar hasta ${this.max()} imágenes.`);
        break;
      }
      try {
        const foto = await readFoto(file);
        // La base de datos no admite la misma imagen dos veces (hash único).
        if (this.fotos().some((f) => f.src === foto.src)) {
          this.notifications.warning(`«${file.name}» ya fue agregada.`);
          continue;
        }
        this.fotos.update((list) => [...list, foto]);
      } catch (err) {
        this.notifications.error(
          err instanceof Error ? err.message : 'No fue posible cargar la imagen.',
        );
      }
    }
    this.onChange(this.fotos());
    this.onTouched();
  }

  protected quitar(id: number): void {
    this.fotos.update((list) => list.filter((f) => f.id !== id));
    this.onChange(this.fotos());
  }
}
