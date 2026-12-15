import { Injectable, computed, signal } from '@angular/core';
import { Role } from '../models';

// Cuentas de demostración: se sustituyen por el login real cuando exista backend.
// El rol se deduce de la cuenta, por eso el login no pide elegirlo.
const DEMO_ACCOUNTS: { role: Role; username: string; password: string }[] = [
  { role: 'Tutor', username: 'tutor', password: 'tutor' },
  { role: 'Administrador', username: 'admin', password: 'admin' },
];

@Injectable({ providedIn: 'root' })
export class AuthService {
  readonly role = signal<Role | null>(null);
  readonly username = signal('');
  readonly isLoggedIn = computed(() => this.role() !== null);

  login(username: string, password: string): boolean {
    const account = DEMO_ACCOUNTS.find((a) => a.username === username && a.password === password);
    if (!account) return false;
    this.role.set(account.role);
    this.username.set(account.username);
    return true;
  }

  logout(): void {
    this.role.set(null);
    this.username.set('');
  }
}
