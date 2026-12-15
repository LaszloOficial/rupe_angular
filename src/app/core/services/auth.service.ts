import { Injectable, computed, signal } from '@angular/core';
import { Role } from '../models';

// Credenciales de demostración: se sustituyen por el login real cuando exista backend.
const DEMO_CREDENTIALS: Record<Role, { username: string; password: string }> = {
  Tutor: { username: 'tutor', password: 'tutor' },
  Administrador: { username: 'admin', password: 'admin' },
};

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly role = signal<Role | null>(null);
  readonly username = signal('');
  readonly isLoggedIn = computed(() => this.role() !== null);

  login(role: Role, username: string, password: string): boolean {
    const expected = DEMO_CREDENTIALS[role];
    if (username !== expected.username || password !== expected.password) return false;
    this.role.set(role);
    this.username.set(username);
    return true;
  }

  logout(): void {
    this.role.set(null);
    this.username.set('');
  }
}
