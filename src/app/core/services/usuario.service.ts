import { Injectable, signal } from '@angular/core';
import { INITIAL_USUARIOS } from '../mock-data';
import { Usuario } from '../models';

@Injectable({ providedIn: 'root' })
export class UsuarioService {
  readonly usuarios = signal<Usuario[]>(INITIAL_USUARIOS);

  byId(id: number): Usuario | undefined {
    return this.usuarios().find((u) => u.id === id);
  }

  porNombreUsuario(nombreUsuario: string): Usuario | undefined {
    return this.usuarios().find((u) => u.nombreUsuario === nombreUsuario);
  }
}
