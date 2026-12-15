import { Component, inject } from '@angular/core';
import { RouterLink } from '@angular/router';
import { PetService } from '../../core/services/pet.service';
import { PageHeadingComponent } from '../../shared/page-heading.component';

@Component({
  selector: 'app-pets-list',
  imports: [RouterLink, PageHeadingComponent],
  template: `
    <app-page-heading
      title="Mis mascotas"
      subtitle="Consulta y administra tus mascotas registradas."
    />
    <a class="btn" routerLink="/panel/mascotas/nueva">＋ Registrar mascota</a>

    <div class="table-wrap mt-18">
      <table>
        <thead>
          <tr>
            <th>Fotografía</th>
            <th>Nombre</th>
            <th>Raza</th>
            <th>Color</th>
            <th>Estado</th>
          </tr>
        </thead>
        <tbody>
          @for (p of pets.pets(); track p.id) {
            <tr>
              <td>
                @if (p.photo) {
                  <img class="thumb" [src]="p.photo" [alt]="p.name" />
                } @else {
                  Sin foto
                }
              </td>
              <td>{{ p.name }}</td>
              <td>{{ p.breed }}</td>
              <td>{{ p.color }}</td>
              <td>{{ p.status }}</td>
            </tr>
          } @empty {
            <tr>
              <td colspan="5" class="muted">Aún no has registrado mascotas.</td>
            </tr>
          }
        </tbody>
      </table>
    </div>
  `,
  styles: `
    .thumb {
      width: 75px;
      height: 60px;
      object-fit: cover;
      border-radius: 6px;
    }
  `,
})
export class PetsListComponent {
  protected readonly pets = inject(PetService);
}
