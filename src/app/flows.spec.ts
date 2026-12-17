import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { AuthService } from './core/services/auth.service';
import { MascotaService } from './core/services/mascota.service';
import { NotificationService } from './core/services/notification.service';
import { RazaService } from './core/services/raza.service';
import { ReporteService } from './core/services/reporte.service';

type Field = HTMLInputElement | HTMLTextAreaElement;

function type(el: Field, value: string) {
  el.value = value;
  el.dispatchEvent(new Event('input'));
}
function choose(select: HTMLSelectElement, index: number) {
  select.selectedIndex = index;
  select.dispatchEvent(new Event('change'));
}

describe('Flujos principales', () => {
  let harness: RouterTestingHarness;
  let el: HTMLElement;
  const field = <T extends Element>(selector: string) => el.querySelector<T>(selector)!;
  const toasts = () => TestBed.inject(NotificationService).toasts();
  const login = (user: string) => TestBed.inject(AuthService).login(user, user);

  async function open(url: string) {
    await harness.navigateByUrl(url);
    el = harness.routeNativeElement as HTMLElement;
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({ providers: [provideRouter(routes)] });
    harness = await RouterTestingHarness.create();
  });

  it('inicio: lista solo los reportes activos, con recompensa y folio', async () => {
    await open('/');
    expect(el.querySelectorAll('.lost-card')).toHaveLength(2);
    expect(el.textContent).toContain('RU-001');
    expect(el.textContent).toContain('Recompensa: $500');
    expect(el.textContent).not.toContain('RU-003');
  });

  it('login: credenciales incorrectas muestran error; correctas llevan al panel', async () => {
    await open('/acceder');
    expect(el.querySelector('select')).toBeNull(); // el rol se deduce de la cuenta
    type(field('input[type=text]'), 'tutor');
    type(field('input[type=password]'), 'mala');
    field('form').dispatchEvent(new Event('submit'));
    expect(toasts()).toMatchObject([
      { kind: 'error', text: expect.stringContaining('incorrectos') },
    ]);

    type(field('input[type=password]'), 'tutor');
    field('form').dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/panel/principal');
    expect(TestBed.inject(AuthService).role()).toBe('Tutor');
  });

  it('login: el administrador entra con sus credenciales sin elegir rol', async () => {
    await open('/acceder');
    type(field('input[type=text]'), 'admin');
    type(field('input[type=password]'), 'admin');
    field('form').dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
    expect(TestBed.inject(AuthService).role()).toBe('Administrador');
  });

  it('avistamiento público: exige folio activo y lugar, y agrega el avistamiento', async () => {
    await open('/avistamiento');
    const submit = field<HTMLButtonElement>('button[type=submit]');
    const folio = field<HTMLInputElement>('input[type=text]');
    expect(submit.disabled).toBe(true);

    type(folio, 'RU-003'); // resuelto
    harness.detectChanges();
    expect(submit.disabled).toBe(true);
    expect(el.querySelector('.hint-error')).not.toBeNull();

    type(folio, 'ru-001');
    harness.detectChanges();
    expect(submit.disabled).toBe(true); // falta el lugar

    const [lat, lng] = Array.from(
      el.querySelectorAll<HTMLInputElement>('app-location-field input'),
    );
    type(lat, '19.4326');
    type(lng, '-99,1332'); // acepta coma decimal
    type(field('textarea'), 'Vi al perro cerca del parque');
    harness.detectChanges();
    expect(submit.disabled).toBe(false);

    field('form').dispatchEvent(new Event('submit'));
    harness.detectChanges();
    expect(toasts()).toMatchObject([{ kind: 'success', text: expect.stringContaining('RU-001') }]);
    const [guardado] = TestBed.inject(ReporteService).porId(1)!.avistamientos;
    expect(guardado).toMatchObject({
      lugar: { lat: 19.4326, lng: -99.1332 },
      observaciones: 'Vi al perro cerca del parque',
      nombre: null,
    });
  });

  it('las rutas del panel exigen sesión y respetan el rol', async () => {
    const router = TestBed.inject(Router);
    await open('/panel/principal');
    expect(router.url).toBe('/acceder');

    login('tutor');
    await open('/panel/razas');
    expect(router.url).toBe('/panel/principal');
    await open('/panel/mascotas');
    expect(router.url).toBe('/panel/mascotas');
  });

  it('mascotas: el tutor registra una mascota con los datos de la tabla', async () => {
    login('tutor');
    await open('/panel/mascotas/nueva');
    const submit = field<HTMLButtonElement>('button[type=submit]');
    expect(submit.disabled).toBe(true);

    type(field('[formcontrolname=nombre]'), 'Toby');
    choose(field('[formcontrolname=sexo]'), 1); // Macho
    type(field('[formcontrolname=fechaNacimiento]'), '2023-01-05');
    choose(field('[formcontrolname=razaId]'), 2); // Beagle
    type(field('[formcontrolname=colorPrincipal]'), 'Café');
    harness.detectChanges();
    expect(submit.disabled).toBe(false);

    field('form').dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/panel/mascotas');
    expect(TestBed.inject(MascotaService).deUsuario(2).at(-1)).toMatchObject({
      nombre: 'Toby',
      sexo: 'Macho',
      razaId: 2,
      colorPrincipal: 'Café',
      usuarioId: 2,
    });
    expect(toasts()).toMatchObject([
      { kind: 'success', text: 'Mascota registrada correctamente.' },
    ]);
  });

  it('reportes: el tutor crea un reporte con fecha, lugar y recompensa', async () => {
    login('tutor');
    await open('/panel/reportes/nuevo');
    choose(field('[formcontrolname=mascotaId]'), 1); // Max
    type(field('[formcontrolname=fechaVistoUltimaVez]'), '2026-11-20T10:00');
    const [lat, lng] = Array.from(
      el.querySelectorAll<HTMLInputElement>('app-location-field input'),
    );
    type(lat, '19.35');
    type(lng, '-99.16');
    type(field('[formcontrolname=recompensa]'), '250');
    harness.detectChanges();

    field('form').dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/panel/reportes');
    expect(TestBed.inject(ReporteService).porId(4)).toMatchObject({
      mascotaId: 1,
      estado: 'Activo',
      recompensa: 250,
      lugarVistoUltimaVez: { lat: 19.35, lng: -99.16 },
    });
  });

  it('razas: un nombre duplicado muestra un pop-up de error y mantiene abierto el modal', async () => {
    login('admin');
    await open('/panel/razas');
    field<HTMLButtonElement>('button.btn-green').click();
    harness.detectChanges();
    type(field('.modal input'), 'labrador RETRIEVER');
    type(field('.modal textarea'), 'Una descripción distinta');
    field('.modal form').dispatchEvent(new Event('submit'));
    harness.detectChanges();

    expect(toasts()).toMatchObject([{ kind: 'error', text: 'Ya existe una raza con ese nombre.' }]);
    expect(el.querySelector('.modal')).not.toBeNull();
  });

  it('razas: no deja eliminar una raza con mascotas registradas', async () => {
    vi.spyOn(window, 'confirm').mockReturnValue(true);
    login('admin');
    await open('/panel/razas');
    const fila = Array.from(el.querySelectorAll('tbody tr')).find((tr) =>
      tr.textContent?.includes('Labrador Retriever'),
    )!;
    fila.querySelector<HTMLButtonElement>('.btn-red')!.click();
    harness.detectChanges();

    expect(toasts()).toMatchObject([
      { kind: 'error', text: expect.stringContaining('mascotas registradas') },
    ]);
    expect(TestBed.inject(RazaService).byId(17)).toBeDefined();
    vi.restoreAllMocks();
  });

  it('ficha: muestra historial y, si se bloquea la ventana de impresión, un pop-up de error', async () => {
    vi.spyOn(window, 'open').mockReturnValue(null);
    login('tutor');
    await open('/panel/reportes');
    const button = (text: string) =>
      Array.from(el.querySelectorAll<HTMLButtonElement>('button')).find((b) =>
        b.textContent?.includes(text),
      )!;
    button('Ver ficha').click();
    harness.detectChanges();
    expect(el.querySelector('.historial')?.textContent).toContain('Reporte creado');

    button('Imprimir').click();
    harness.detectChanges();
    expect(toasts()).toMatchObject([
      { kind: 'error', text: expect.stringContaining('ventanas emergentes') },
    ]);
    vi.restoreAllMocks();
  });

  it('reportes: cada fila muestra un minimapa del último lugar visto (con texto si no hay mapa)', async () => {
    login('tutor');
    await open('/panel/reportes');
    expect(el.querySelectorAll('app-mini-map')).toHaveLength(3);
    // En el entorno de pruebas no hay canvas ni red: el minimapa cae a las coordenadas.
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(el.querySelector('app-mini-map .note')?.textContent).toContain('19.34670, -99.16180');
    expect(el.querySelector<HTMLAnchorElement>('app-mini-map a')?.href).toContain(
      'openstreetmap.org',
    );
  });

  it('formularios: el campo de ubicación incluye un mapa y conserva las coordenadas manuales', async () => {
    login('tutor');
    await open('/panel/reportes/nuevo');
    expect(el.querySelector('app-location-field .map')).not.toBeNull();
    expect(el.querySelectorAll('app-location-field input')).toHaveLength(2);
  });
});
