import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { App } from './app';
import { NotificationService } from './core/services/notification.service';

describe('App', () => {
  async function render() {
    await TestBed.configureTestingModule({
      imports: [App],
      providers: [provideRouter([])],
    }).compileComponents();
    const fixture = TestBed.createComponent(App);
    await fixture.whenStable();
    return fixture;
  }

  it('muestra la cabecera y el pie del prototipo', async () => {
    const el = (await render()).nativeElement as HTMLElement;
    expect(el.querySelector('.brand')?.textContent).toContain('RUPE');
    expect(el.querySelector('.site-footer')?.textContent).toContain('Datos ficticios');
  });

  it('muestra las notificaciones como pop-ups y permite cerrarlas', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    const notifications = TestBed.inject(NotificationService);

    notifications.success('Mascota registrada correctamente.');
    notifications.error('Algo salió mal.');
    await fixture.whenStable();
    expect(el.querySelector('.toast-success')?.textContent).toContain(
      'Mascota registrada correctamente.',
    );
    expect(el.querySelector('.toast-error')?.getAttribute('role')).toBe('alert');

    el.querySelector<HTMLButtonElement>('.toast-success .close')!.click();
    await fixture.whenStable();
    expect(el.querySelector('.toast-success')).toBeNull();
    expect(el.querySelectorAll('.toast')).toHaveLength(1);

    notifications.toasts().forEach((t) => notifications.dismiss(t.id));
  });
});
