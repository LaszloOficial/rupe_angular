import { Component, computed, inject } from '@angular/core';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../core/services/auth.service';

@Component({
  selector: 'app-header',
  imports: [RouterLink],
  template: `
    <header class="app-header">
      <a class="brand" routerLink="/" (click)="auth.logout()">🐶 RUPE</a>
      <nav class="nav" aria-label="Acceso">
        @if (auth.role(); as role) {
          <span class="session">Sesión: {{ role }}</span>
          <button type="button" class="btn btn-ghost-light" (click)="logout()">
            Cerrar sesión
          </button>
        } @else {
          <a class="btn" routerLink="/acceder">Acceder</a>
        }
        <a class="btn btn-orange" [routerLink]="sightingLink()"
          >¿Has visto un perrito extraviado?</a
        >
      </nav>
    </header>
  `,
  styles: `
    .app-header {
      background: var(--header-bg);
      border-bottom: 1px solid var(--border);
      color: #fff;
      padding: 16px 4%;
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 14px;
    }
    .brand {
      font-size: 25px;
      font-weight: 800;
      letter-spacing: 1px;
      color: #fff;
      text-decoration: none;
    }
    .nav {
      display: flex;
      align-items: center;
      flex-wrap: wrap;
      gap: 10px;
    }
    .session {
      font-size: 13px;
    }
  `,
})
export class HeaderComponent {
  protected readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  protected readonly sightingLink = computed(() =>
    this.auth.isLoggedIn() ? '/panel/avistamiento' : '/avistamiento',
  );

  protected logout(): void {
    this.auth.logout();
    this.router.navigateByUrl('/');
  }
}
