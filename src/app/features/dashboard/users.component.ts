import { Component, inject } from '@angular/core';
import { Usuario } from '../../core/models';
import { UsuarioService } from '../../core/services/usuario.service';
import { nombreCompleto } from '../../core/utils';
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
            <th>Usuario</th>
            <th>Correo</th>
            <th>Teléfono</th>
            <th>Rol</th>
          </tr>
        </thead>
        <tbody>
          @for (u of usuarios.usuarios(); track u.id) {
            <tr>
              <td>{{ nombre(u) }}</td>
              <td>{{ u.nombreUsuario }}</td>
              <td>{{ u.email }}</td>
              <td>{{ u.telefono }}</td>
              <td>{{ u.rol }}</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
})
export class UsersComponent {
  protected readonly usuarios = inject(UsuarioService);
  protected nombre(u: Usuario): string {
    return nombreCompleto(u);
  }
}
