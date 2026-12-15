import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let auth: AuthService;
  beforeEach(() => (auth = TestBed.inject(AuthService)));

  it('inicia sesión y deduce el rol de las credenciales', () => {
    expect(auth.login('tutor', 'tutor')).toBe(true);
    expect(auth.role()).toBe('Tutor');
    auth.logout();
    expect(auth.login('admin', 'admin')).toBe(true);
    expect(auth.role()).toBe('Administrador');
    expect(auth.username()).toBe('admin');
  });

  it('rechaza credenciales incorrectas', () => {
    expect(auth.login('tutor', 'admin')).toBe(false);
    expect(auth.login('admin', 'tutor')).toBe(false);
    expect(auth.login('', '')).toBe(false);
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('cierra la sesión', () => {
    auth.login('tutor', 'tutor');
    auth.logout();
    expect(auth.role()).toBeNull();
    expect(auth.username()).toBe('');
  });
});
