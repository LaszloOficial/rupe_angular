import { Component } from '@angular/core';
import { DEMO_USERS } from '../../core/mock-data';
import { PageHeadingComponent } from '../../shared/page-heading.component';

@Component({
  selector: 'app-users',
  imports: [PageHeadingComponent],
  template: `
    <app-page-heading
      title="Gestión de usuarios"
      subtitle="Consulta los usuarios registrados en RUPE."
    />
    <div class="table-wrap">
      <table>
        <thead>
          <tr>
            <th>Nombre</th>
            <th>Correo</th>
            <th>Rol</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          @for (u of users; track u.email) {
            <tr>
              <td>{{ u.name }}</td>
              <td>{{ u.email }}</td>
              <td>{{ u.role }}</td>
              <td>{{ u.status }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class UsersComponent {
  protected readonly users = DEMO_USERS;
}
