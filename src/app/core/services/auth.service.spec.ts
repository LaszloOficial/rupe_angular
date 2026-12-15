import { TestBed } from '@angular/core/testing';
import { AuthService } from './auth.service';

describe('AuthService', () => {
  let auth: AuthService;
  beforeEach(() => (auth = TestBed.inject(AuthService)));

  it('inicia sesión con las credenciales demo de cada rol', () => {
    expect(auth.login('Tutor', 'tutor', 'tutor')).toBe(true);
    expect(auth.role()).toBe('Tutor');
    auth.logout();
    expect(auth.login('Administrador', 'admin', 'admin')).toBe(true);
    expect(auth.isLoggedIn()).toBe(true);
  });

  it('rechaza credenciales incorrectas o de otro rol', () => {
    expect(auth.login('Tutor', 'admin', 'admin')).toBe(false);
    expect(auth.login('Administrador', 'tutor', 'tutor')).toBe(false);
    expect(auth.isLoggedIn()).toBe(false);
  });

  it('cierra la sesión', () => {
    auth.login('Tutor', 'tutor', 'tutor');
    auth.logout();
    expect(auth.role()).toBeNull();
    expect(auth.username()).toBe('');
  });
});
