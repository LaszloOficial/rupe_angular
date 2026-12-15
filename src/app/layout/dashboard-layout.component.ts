import { Component, computed, inject } from '@angular/core';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { MENUS } from '../core/menus';
import { AuthService } from '../core/services/auth.service';
import { FlashMessageComponent } from '../shared/flash-message.component';

/** Estructura del área autenticada: menú lateral según el rol y zona de contenido. */
@Component({
  selector: 'app-dashboard-layout',
  imports: [RouterLink, RouterLinkActive, RouterOutlet, FlashMessageComponent],
  template: `
    <div class="dashboard">
      <aside class="sidebar">
        <div class="role">{{ auth.role() }}</div>
        <nav aria-label="Menú del panel">
          @for (item of menu(); track item.path) {
            <a
              [routerLink]="item.path"
              routerLinkActive="active"
              [routerLinkActiveOptions]="{ exact: true }"
              >{{ item.label }}</a
            >
          }
        </nav>
      </aside>
      <main class="content">
        <app-flash-message />
        <router-outlet />
      </main>
    </div>
  `,
  styleUrl: './dashboard-layout.component.css',
})
export class DashboardLayoutComponent {
  protected readonly auth = inject(AuthService);
  protected readonly menu = computed(() => {
    const role = this.auth.role();
    return role ? MENUS[role] : [];
  });
}
