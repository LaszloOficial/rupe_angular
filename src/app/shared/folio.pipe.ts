import { Pipe, PipeTransform } from '@angular/core';
import { formatFolio } from '../core/utils';

/** 1 → «RU-001» */
@Pipe({ name: 'folio' })
export class FolioPipe implements PipeTransform {
  transform(id: number): string {
    return formatFolio(id);
  }
}
