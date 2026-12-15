import { Component, inject } from '@angular/core';
import { NonNullableFormBuilder, ReactiveFormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { Role } from '../../core/models';
import { AuthService } from '../../core/services/auth.service';
import { NotificationService } from '../../core/services/notification.service';

@Component({
  selector: 'app-login',
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent {
  private readonly auth = inject(AuthService);
  private readonly notifications = inject(NotificationService);
  private readonly router = inject(Router);

  protected readonly roles: Role[] = ['Tutor', 'Administrador'];
  protected readonly form = inject(NonNullableFormBuilder).group({
    role: 'Tutor' as Role,
    username: '',
    password: '',
  });

  protected submit(): void {
    const { role, username, password } = this.form.getRawValue();
    if (this.auth.login(role, username, password)) {
      this.router.navigateByUrl('/panel/principal');
    } else {
      this.notifications.error('El usuario o la contraseña son incorrectos.');
    }
  }
}
