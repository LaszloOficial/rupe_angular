import { Validators } from '@angular/forms';

/** Texto obligatorio que no sea solo espacios (`required` por sí solo los acepta). */
export const noVacio = Validators.pattern(/\S/);
