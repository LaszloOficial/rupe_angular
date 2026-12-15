import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { AuthService } from './core/services/auth.service';
import { NotificationService } from './core/services/notification.service';
import { ReportService } from './core/services/report.service';

function type(el: HTMLInputElement | HTMLTextAreaElement, value: string) {
  el.value = value;
  el.dispatchEvent(new Event('input'));
}

describe('Flujos principales', () => {
  let harness: RouterTestingHarness;

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    harness = await RouterTestingHarness.create();
  });

  it('inicio: lista solo los reportes activos', async () => {
    await harness.navigateByUrl('/');
    const el = harness.routeNativeElement as HTMLElement;
    expect(el.querySelectorAll('.lost-card')).toHaveLength(2);
    expect(el.textContent).not.toContain('RU-003');
  });

  it('login: credenciales correctas llevan al panel y las incorrectas muestran error', async () => {
    await harness.navigateByUrl('/acceder');
    const el = harness.routeNativeElement as HTMLElement;
    type(el.querySelector('input[type=text]')!, 'tutor');
    type(el.querySelector('input[type=password]')!, 'mala');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    harness.detectChanges();
    expect(TestBed.inject(NotificationService).toasts()).toMatchObject([
      { kind: 'error', text: expect.stringContaining('incorrectos') },
    ]);

    type(el.querySelector('input[type=password]')!, 'tutor');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/panel/principal');
    expect(TestBed.inject(AuthService).role()).toBe('Tutor');
  });

  it('avistamiento público: solo se habilita con un folio activo y agrega el avistamiento', async () => {
    await harness.navigateByUrl('/avistamiento');
    const el = harness.routeNativeElement as HTMLElement;
    const submit = el.querySelector<HTMLButtonElement>('button[type=submit]')!;
    const folio = el.querySelector<HTMLInputElement>('input[type=text]')!;
    expect(submit.disabled).toBe(true);

    type(folio, 'RU-003'); // resuelto
    harness.detectChanges();
    expect(submit.disabled).toBe(true);
    expect(el.querySelector('.hint-error')).not.toBeNull();

    type(folio, 'ru-001');
    harness.detectChanges();
    expect(submit.disabled).toBe(false);
    type(el.querySelector('textarea')!, 'Vi al perro cerca del parque');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    harness.detectChanges();

    expect(TestBed.inject(NotificationService).toasts()).toMatchObject([
      { kind: 'success', text: expect.stringContaining('RU-001') },
    ]);
    expect(TestBed.inject(ReportService).findByFolio('RU-001')?.sightings[0].notes).toBe(
      'Vi al perro cerca del parque',
    );
  });

  it('las rutas del panel exigen sesión y respetan el rol', async () => {
    const router = TestBed.inject(Router);
    await harness.navigateByUrl('/panel/principal');
    expect(router.url).toBe('/acceder');

    TestBed.inject(AuthService).login('tutor', 'tutor');
    await harness.navigateByUrl('/panel/razas');
    expect(router.url).toBe('/panel/principal');
    await harness.navigateByUrl('/panel/mascotas');
    expect(router.url).toBe('/panel/mascotas');
  });

  it('razas: un nombre duplicado muestra un pop-up de error y mantiene abierto el modal', async () => {
    TestBed.inject(AuthService).login('admin', 'admin');
    await harness.navigateByUrl('/panel/razas');
    const el = harness.routeNativeElement as HTMLElement;
    el.querySelector<HTMLButtonElement>('button.btn-green')!.click();
    harness.detectChanges();
    type(el.querySelector('.modal input')!, 'labrador');
    el.querySelector('.modal form')!.dispatchEvent(new Event('submit'));
    harness.detectChanges();

    expect(TestBed.inject(NotificationService).toasts()).toMatchObject([
      { kind: 'error', text: 'Ya existe una raza con ese nombre.' },
    ]);
    expect(el.querySelector('.modal')).not.toBeNull();
  });

  it('ficha: si el navegador bloquea la ventana de impresión se muestra un pop-up de error', async () => {
    vi.spyOn(window, 'open').mockReturnValue(null);
    TestBed.inject(AuthService).login('tutor', 'tutor');
    await harness.navigateByUrl('/panel/reportes');
    const el = harness.routeNativeElement as HTMLElement;
    const button = (text: string) =>
      Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
        b.textContent?.includes(text),
      )!;
    button('Ver ficha').click();
    harness.detectChanges();
    button('Imprimir').click();
    harness.detectChanges();

    expect(TestBed.inject(NotificationService).toasts()).toMatchObject([
      { kind: 'error', text: expect.stringContaining('ventanas emergentes') },
    ]);
    vi.restoreAllMocks();
  });

  it('login: no pide elegir el rol; se deduce de las credenciales', async () => {
    await harness.navigateByUrl('/acceder');
    const el = harness.routeNativeElement as HTMLElement;
    expect(el.querySelector('select')).toBeNull();

    type(el.querySelector('input[type=text]')!, 'admin');
    type(el.querySelector('input[type=password]')!, 'admin');
    el.querySelector('form')!.dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
    expect(TestBed.inject(AuthService).role()).toBe('Administrador');
    expect(TestBed.inject(Router).url).toBe('/panel/principal');
  });
});
