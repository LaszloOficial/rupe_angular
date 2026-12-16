import { Injectable, computed, inject, signal } from '@angular/core';
import { DEMO_PASSWORDS } from '../mock-data';
import { Usuario } from '../models';
import { UsuarioService } from './usuario.service';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly usuarios = inject(UsuarioService);

  readonly usuario = signal<Usuario | null>(null);
  readonly role = computed(() => this.usuario()?.rol ?? null);
  readonly userId = computed(() => this.usuario()?.id ?? null);
  readonly username = computed(() => this.usuario()?.nombreUsuario ?? '');
  readonly isLoggedIn = computed(() => this.usuario() !== null);

  /** Login de demostración: el rol sale del usuario. Se reemplaza por la API cuando exista backend. */
  login(nombreUsuario: string, password: string): boolean {
    const usuario = this.usuarios.porNombreUsuario(nombreUsuario);
    if (!usuario || DEMO_PASSWORDS[nombreUsuario] !== password) return false;
    this.usuario.set(usuario);
    return true;
  }

  logout(): void {
    this.usuario.set(null);
  }
}
