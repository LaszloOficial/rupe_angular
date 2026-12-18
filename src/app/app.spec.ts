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

  it('muestra las notificaciones como pop-ups apilados, semitransparentes, y permite cerrarlas con una salida suave', async () => {
    const fixture = await render();
    const el = fixture.nativeElement as HTMLElement;
    const notifications = TestBed.inject(NotificationService);

    notifications.success('Mascota registrada correctamente.');
    notifications.error('Algo salió mal.');
    notifications.error('Algo salió mal.'); // los repetidos también se apilan
    await fixture.whenStable();
    const toasts = Array.from(el.querySelectorAll<HTMLElement>('.toast'));
    expect(toasts.map((t) => t.textContent?.trim())).toEqual([
      'Mascota registrada correctamente.',
      'Algo salió mal.',
      'Algo salió mal.',
    ]);
    expect(el.querySelector('.toast-error')?.getAttribute('role')).toBe('alert');
    expect(getComputedStyle(toasts[0]).opacity).toBe('0.9'); // 10 % transparente

    el.querySelector<HTMLButtonElement>('.toast-success .close')!.click();
    await fixture.whenStable();
    expect(el.querySelector('.slot.leaving .toast-success')).not.toBeNull(); // sale con animación
    await vi.waitFor(() => {
      fixture.detectChanges();
      expect(el.querySelector('.toast-success')).toBeNull();
    });
    expect(el.querySelectorAll('.toast')).toHaveLength(2);

    notifications.toasts().forEach((t) => notifications.dismiss(t.id));
  });
});
