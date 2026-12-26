import { TestBed } from '@angular/core/testing';
import { Router, provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { routes } from './app.routes';
import { AuthService } from './core/services/auth.service';
import { GeocodingService } from './core/services/geocoding.service';
import { MascotaService } from './core/services/mascota.service';
import { NotificationService } from './core/services/notification.service';
import { RazaService } from './core/services/raza.service';
import { ReporteService } from './core/services/reporte.service';
import { nowLocalIso } from './core/utils';

type Field = HTMLInputElement | HTMLTextAreaElement;

const COORDENADA = /-?\d{1,3}\.\d{3,}/;
const DIRECCION = 'Av. Universidad 1000, Del Carmen, Coyoacán, C.P. 04100';
const DIRECCION_EN_LINEAS = 'Av. Universidad 1000\nDel Carmen\nCoyoacán\nC.P. 04100';

function type(el: Field, value: string) {
  el.value = value;
  el.dispatchEvent(new Event('input'));
}
function choose(select: HTMLSelectElement, index: number) {
  select.selectedIndex = index;
  select.dispatchEvent(new Event('change'));
}
/** Todo lo que una persona puede ver o escuchar: texto, placeholders, etiquetas, alt y title. */
function visibleText(el: HTMLElement): string {
  const attrs = Array.from(el.querySelectorAll('[aria-label],[alt],[title],[placeholder]')).flatMap(
    (n) => ['aria-label', 'alt', 'title', 'placeholder'].map((a) => n.getAttribute(a) ?? ''),
  );
  return [el.textContent ?? '', ...attrs].join(' ');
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
  /** Abre el combo de reportes y elige la opción que contiene ese folio. */
  function elegirReporte(folio: string) {
    field<HTMLInputElement>('app-report-combo input').dispatchEvent(new Event('focus'));
    harness.detectChanges();
    Array.from(el.querySelectorAll<HTMLElement>('app-report-combo [role=option]'))
      .find((o) => o.textContent?.includes(folio))!
      .click();
    harness.detectChanges();
  }

  /** Elige una ubicación haciendo clic en el mapa (en jsdom, el clic cae en el centro del mapa). */
  async function pickOnMap() {
    await vi.waitFor(() => expect(el.querySelector('.leaflet-container')).not.toBeNull());
    el.querySelector('.leaflet-container')!.dispatchEvent(
      new MouseEvent('click', { bubbles: true, clientX: 0, clientY: 0 }),
    );
    await new Promise((resolve) => setTimeout(resolve)); // deja resolver la búsqueda de dirección
    harness.detectChanges();
  }

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(routes),
        {
          provide: GeocodingService,
          useValue: { direccionDe: vi.fn().mockResolvedValue(DIRECCION) },
        },
      ],
    });
    harness = await RouterTestingHarness.create();
  });

  it('inicio: lista solo los reportes activos, con recompensa, folio y mapa, sin coordenadas', async () => {
    await open('/');
    expect(el.querySelectorAll('.lost-card')).toHaveLength(2);
    expect(el.querySelectorAll('.lost-card app-mini-map')).toHaveLength(2);
    expect(el.textContent).toContain('RU-001');
    expect(el.textContent).toContain('Recompensa: $500');
    expect(el.textContent).not.toContain('RU-003');
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(visibleText(el)).not.toMatch(COORDENADA);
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

  it('avistamiento público: al inicio solo está el folio; con un reporte activo aparece el resto y se agrega el avistamiento', async () => {
    await open('/avistamiento');
    expect(el.querySelector('app-report-combo')).not.toBeNull();
    for (const campo of [
      '[formcontrolname=fecha]',
      'app-location-field',
      '[formcontrolname=observaciones]',
      'button[type=submit]',
    ]) {
      expect(el.querySelector(campo), campo).toBeNull(); // todavía no se muestra
    }

    elegirReporte('RU-003'); // resuelto: avisa con un toast rojo y sigue sin mostrar el resto
    expect(toasts()).toMatchObject([
      {
        kind: 'error',
        text: 'El reporte RU-003 está resuelto: solo se pueden registrar avistamientos en reportes activos.',
      },
    ]);
    expect(el.querySelector('[formcontrolname=fecha]')).toBeNull();

    elegirReporte('RU-001'); // activo: aparece desde «Fecha y hora» hasta el botón
    const submit = field<HTMLButtonElement>('button[type=submit]');
    expect(submit.textContent).toContain('Registrar avistamiento');
    expect(submit.disabled).toBe(true); // falta elegir el lugar en el mapa
    expect(visibleText(el)).not.toMatch(/latitud|longitud/i);

    await pickOnMap();
    type(field('[formcontrolname=observaciones]'), 'Vi al perro cerca del parque');
    harness.detectChanges();
    expect(submit.disabled).toBe(false);
    expect(el.querySelector('.rupe-dot-azul')).not.toBeNull(); // el avistamiento se marca en azul

    field('form').dispatchEvent(new Event('submit'));
    harness.detectChanges();
    expect(toasts().at(-1)).toMatchObject({
      kind: 'success',
      text: expect.stringContaining('RU-001'),
    });
    const [guardado] = TestBed.inject(ReporteService).porId(1)!.avistamientos;
    expect(guardado.observaciones).toBe('Vi al perro cerca del parque');
    expect(guardado.nombre).toBeNull();
    expect(guardado.direccionLugar).toBe(DIRECCION);
    // El mapa se centra en el último lugar visto de RU-001, así que el clic de la prueba cae ahí.
    expect(guardado.lugar.lat).toBeCloseTo(19.3467, 3);
    expect(guardado.lugar.lng).toBeCloseTo(-99.1618, 3);
    // El formulario vuelve al inicio: solo el folio.
    expect(el.querySelector('[formcontrolname=fecha]')).toBeNull();
    expect(el.querySelector('button[type=submit]')).toBeNull();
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

  it('reportes: el tutor crea un reporte eligiendo el último lugar visto en el mapa (punto rojo)', async () => {
    login('tutor');
    await open('/panel/reportes/nuevo');
    expect(visibleText(el)).not.toMatch(/latitud|longitud/i);
    choose(field('[formcontrolname=mascotaId]'), 1); // Max
    type(field('[formcontrolname=fechaVistoUltimaVez]'), '2026-11-20T10:00');
    type(field('[formcontrolname=recompensa]'), '250');
    harness.detectChanges();
    expect(field<HTMLButtonElement>('button[type=submit]').disabled).toBe(true); // falta el lugar

    await pickOnMap();
    expect(el.querySelector('.rupe-dot-rojo')).not.toBeNull();
    expect(field<HTMLButtonElement>('button[type=submit]').disabled).toBe(false);

    field('form').dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/panel/reportes');
    const creado = TestBed.inject(ReporteService).porId(4)!;
    expect(creado).toMatchObject({ mascotaId: 1, estado: 'Activo', recompensa: 250 });
    expect(creado.lugarVistoUltimaVez.lat).toBeCloseTo(19.4326, 3);
    expect(creado.direccionVistoUltimaVez).toBe(DIRECCION);
  });

  it('reportes: cada fila muestra un minimapa y no se ve ninguna coordenada', async () => {
    login('tutor');
    await open('/panel/reportes');
    expect(el.querySelectorAll('app-mini-map')).toHaveLength(3);
    // En el entorno de pruebas no hay canvas ni red: el minimapa muestra un aviso, no coordenadas.
    await harness.fixture.whenStable();
    harness.detectChanges();
    expect(el.querySelector('app-mini-map .note')?.textContent).toContain('Mapa no disponible');
    expect(visibleText(el)).not.toMatch(COORDENADA);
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

  it('ficha: muestra mapa con leyenda, historial y sin coordenadas; si se bloquea la impresión, un pop-up de error', async () => {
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
    expect(el.querySelector('.legend')?.textContent).toContain('Último lugar visto');
    expect(el.querySelector('.legend')?.textContent).toContain('Avistamientos');
    expect(visibleText(el)).not.toMatch(COORDENADA);

    button('Imprimir').click();
    harness.detectChanges();
    expect(toasts()).toMatchObject([
      { kind: 'error', text: expect.stringContaining('ventanas emergentes') },
    ]);
    vi.restoreAllMocks();
  });

  /** Llena los datos obligatorios de la mascota en «Registrar mascota». */
  function llenarMascota(nombre: string) {
    type(field('[formcontrolname=nombre]'), nombre);
    choose(field('[formcontrolname=sexo]'), 1);
    type(field('[formcontrolname=fechaNacimiento]'), '2023-01-05');
    choose(field('[formcontrolname=razaId]'), 2);
    type(field('[formcontrolname=colorPrincipal]'), 'Café');
  }

  it('mascotas: el interruptor «extraviada» muestra el formulario de reporte y exige sus campos', async () => {
    login('tutor');
    await open('/panel/mascotas/nueva');
    const submit = field<HTMLButtonElement>('button[type=submit]');
    expect(el.querySelector('app-report-fields')).toBeNull();

    llenarMascota('Toby');
    harness.detectChanges();
    expect(submit.disabled).toBe(false); // sin extravío basta con los datos de la mascota
    expect(submit.textContent).toContain('Guardar mascota');

    field<HTMLInputElement>('input[role=switch]').click();
    harness.detectChanges();
    expect(el.querySelector('app-report-fields')).not.toBeNull();
    expect(submit.disabled).toBe(true); // ahora faltan fecha y lugar
    expect(submit.textContent).toContain('crear reporte');

    field<HTMLInputElement>('input[role=switch]').click(); // se desactiva otra vez
    harness.detectChanges();
    expect(el.querySelector('app-report-fields')).toBeNull();
    expect(submit.disabled).toBe(false);
  });

  it('mascotas: con «extraviada» activado se crean la mascota y su reporte en un solo paso', async () => {
    login('tutor');
    await open('/panel/mascotas/nueva');
    llenarMascota('Toby');
    field<HTMLInputElement>('input[role=switch]').click();
    harness.detectChanges();

    type(field('[formcontrolname=fechaVistoUltimaVez]'), '2026-11-20T10:00');
    type(field('[formcontrolname=recompensa]'), '300');
    await pickOnMap();
    expect(el.querySelector('.rupe-dot-rojo')).not.toBeNull();
    expect(field<HTMLButtonElement>('button[type=submit]').disabled).toBe(false);

    field('form').dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();

    const mascota = TestBed.inject(MascotaService).deUsuario(2).at(-1)!;
    const reporte = TestBed.inject(ReporteService).porId(4)!;
    expect(mascota.nombre).toBe('Toby');
    expect(reporte).toMatchObject({ mascotaId: mascota.id, estado: 'Activo', recompensa: 300 });
    expect(reporte.direccionVistoUltimaVez).toBe(DIRECCION);
    expect(TestBed.inject(Router).url).toBe('/panel/reportes');
    expect(toasts()).toMatchObject([{ kind: 'success', text: expect.stringContaining('RU-004') }]);
  });

  it('mascotas: si el reporte no es válido no se crea nada (ni la mascota)', async () => {
    login('tutor');
    await open('/panel/mascotas/nueva');
    llenarMascota('Toby');
    field<HTMLInputElement>('input[role=switch]').click();
    harness.detectChanges();
    type(field('[formcontrolname=fechaVistoUltimaVez]'), '2999-01-01T00:00'); // fecha futura
    await pickOnMap();

    field('form').dispatchEvent(new Event('submit'));
    await harness.fixture.whenStable();

    expect(toasts()).toMatchObject([
      { kind: 'error', text: expect.stringContaining('no sean futuras') },
    ]);
    expect(TestBed.inject(MascotaService).mascotas()).toHaveLength(2);
    expect(TestBed.inject(ReporteService).reportes()).toHaveLength(3);
    expect(TestBed.inject(Router).url).toBe('/panel/mascotas/nueva');
  });

  it('direcciones: se muestran en inicio, reportes y ficha, y se obtienen y pueden corregirse al elegir el punto', async () => {
    // Direcciones de los reportes de ejemplo: inicio (público), tabla de reportes y ficha.
    await open('/');
    expect(el.textContent).toContain('Av. Universidad 1000, Del Carmen, Coyoacán, C.P. 04100');

    login('tutor');
    await open('/panel/reportes');
    expect(el.textContent).toContain(
      'Calle Xola 500, Narvarte Poniente, Benito Juárez, C.P. 03020',
    );
    Array.from(el.querySelectorAll<HTMLButtonElement>('button'))
      .find((b) => b.textContent?.includes('Ver ficha'))!
      .click();
    harness.detectChanges();
    expect(el.querySelector('app-report-dialog')?.textContent).toContain(
      'Lugar: Av. Universidad 1000',
    );

    // Al elegir un punto en el mapa se obtiene la dirección y se muestra en un campo editable, sin coordenadas.
    await open('/panel/reportes/nuevo');
    await pickOnMap();
    expect(field<HTMLTextAreaElement>('.direccion-campo textarea').value).toBe(DIRECCION_EN_LINEAS);
    expect(visibleText(el)).not.toMatch(COORDENADA);
  });

  it('avistamiento: el combo de reportes agrupa activos e inactivos, con el nombre de la mascota, y se puede buscar escribiendo', async () => {
    TestBed.inject(ReporteService).cancelar(2); // RU-002 pasa a ser inactivo
    await open('/avistamiento');
    const entrada = field<HTMLInputElement>('app-report-combo input');
    entrada.dispatchEvent(new Event('focus'));
    harness.detectChanges();

    expect(
      Array.from(el.querySelectorAll('.combo-titulo')).map((t) => t.textContent?.trim()),
    ).toEqual(['Reportes activos', 'Reportes inactivos (no admiten avistamientos)']);
    const textos = () =>
      Array.from(el.querySelectorAll('[role=option]')).map((o) => o.textContent?.trim());
    expect(textos()).toEqual([
      'RU-001 · Max',
      'RU-002 · Luna — Cancelado',
      'RU-003 · Luna — Resuelto',
    ]);
    expect(el.querySelectorAll('.opcion-activa')).toHaveLength(1); // verde
    expect(el.querySelectorAll('.opcion-inactiva')).toHaveLength(2); // rojo grisáceo

    type(entrada, 'luna');
    harness.detectChanges();
    expect(textos()).toEqual(['RU-002 · Luna — Cancelado', 'RU-003 · Luna — Resuelto']);
  });

  it('avistamiento: un reporte inactivo avisa con un toast rojo y no muestra el resto del formulario', async () => {
    TestBed.inject(ReporteService).cancelar(2); // RU-002 pasa a ser inactivo (cancelado)
    await open('/avistamiento');
    const entrada = field<HTMLInputElement>('app-report-combo input');

    elegirReporte('RU-002');
    expect(entrada.classList.contains('estado-inactivo')).toBe(true);
    expect(toasts().at(-1)).toMatchObject({
      kind: 'error',
      text: 'El reporte RU-002 está cancelado: solo se pueden registrar avistamientos en reportes activos.',
    });
    expect(el.querySelector('button[type=submit]')).toBeNull();
    expect(el.querySelector('.hint-error')).toBeNull(); // el aviso es un toast, no texto dentro del formulario

    elegirReporte('RU-001'); // activo: se muestra el formulario
    expect(entrada.classList.contains('estado-activo')).toBe(true);
    expect(el.querySelector('button[type=submit]')).not.toBeNull();

    elegirReporte('RU-003'); // y si vuelve a elegir uno inactivo, se oculta de nuevo
    expect(el.querySelector('button[type=submit]')).toBeNull();
    expect(TestBed.inject(ReporteService).porId(3)!.avistamientos).toHaveLength(0);
  });

  it('avistamiento: la fecha y hora deben estar entre las del reporte y las actuales', async () => {
    await open('/avistamiento');
    elegirReporte('RU-001'); // visto por última vez: 2026-11-15T18:30
    const fecha = field<HTMLInputElement>('[formcontrolname=fecha]');
    const submit = field<HTMLButtonElement>('button[type=submit]');
    await pickOnMap();

    // El calendario recibe los límites: la fecha del reporte y la hora actual.
    expect(fecha.getAttribute('min')).toBe('2026-11-15T18:30');
    expect(fecha.getAttribute('max')).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/);
    expect(el.textContent).toContain(
      'Entre 15/11/2026 18:30 (fecha del reporte) y la fecha y hora actual.',
    );
    expect(submit.disabled).toBe(false); // la fecha por defecto es la actual

    type(fecha, '2026-11-10T10:00'); // antes del reporte
    harness.detectChanges();
    expect(submit.disabled).toBe(true);
    expect(field('.hint-error').textContent).toContain(
      'anteriores a las del reporte (15/11/2026 18:30)',
    );

    type(fecha, '2999-01-01T00:00'); // futura
    harness.detectChanges();
    expect(submit.disabled).toBe(true);
    expect(field('.hint-error').textContent).toContain('posteriores a la fecha y hora actual');

    type(fecha, '2026-11-20T10:00'); // dentro del rango
    harness.detectChanges();
    expect(submit.disabled).toBe(false);
    expect(el.querySelector('.hint-error')).toBeNull();
  });

  it('avistamiento: una fecha fuera de rango se ajusta al límite más cercano al terminar de editar', async () => {
    await open('/avistamiento');
    elegirReporte('RU-001');
    const fecha = field<HTMLInputElement>('[formcontrolname=fecha]');

    type(fecha, '2026-11-10T10:00');
    fecha.dispatchEvent(new Event('blur'));
    harness.detectChanges();
    expect(fecha.value).toBe('2026-11-15T18:30');
    expect(toasts().at(-1)).toMatchObject({
      kind: 'info',
      text: expect.stringContaining('15/11/2026 18:30'),
    });

    type(fecha, '2999-01-01T00:00');
    fecha.dispatchEvent(new Event('blur'));
    harness.detectChanges();
    expect(fecha.value <= nowLocalIso()).toBe(true); // se ajustó a la fecha y hora actuales
    expect(fecha.value > '2026-12-01T00:00').toBe(true);
  });

  describe('datos personales del avistamiento', () => {
    const PERSONALES = [
      'nombre',
      'apellidoPaterno',
      'apellidoMaterno',
      'telefono',
      'email',
      'direccion',
    ];
    const campo = (nombre: string) =>
      el.querySelector<HTMLInputElement>(`[formcontrolname=${nombre}]`);
    const interruptor = () => field<HTMLInputElement>('input[role=switch]');

    it('están desactivados por defecto: solo se muestran si se activa el interruptor', async () => {
      await open('/avistamiento');
      elegirReporte('RU-001');
      expect(el.textContent).toContain('¿Deseas dejar tus datos personales?');
      expect(interruptor().checked).toBe(false);
      for (const nombre of PERSONALES) expect(campo(nombre), nombre).toBeNull();

      interruptor().click();
      harness.detectChanges();
      for (const nombre of PERSONALES) expect(campo(nombre), nombre).not.toBeNull();
      expect(
        Array.from(el.querySelectorAll('.personales .field > span')).map((e) =>
          e.textContent?.trim(),
        ),
      ).toEqual([
        'Nombre',
        'Apellido paterno',
        'Apellido materno',
        'Teléfono de contacto',
        'Correo electrónico',
        'Dirección',
      ]);
    });

    it('al apagar el interruptor se ocultan y se descartan los datos escritos', async () => {
      await open('/avistamiento');
      elegirReporte('RU-001');
      interruptor().click();
      harness.detectChanges();
      type(campo('nombre')!, 'Ana');
      type(campo('email')!, 'ana@email.com');

      interruptor().click(); // apagar
      harness.detectChanges();
      for (const nombre of PERSONALES) expect(campo(nombre), nombre).toBeNull();

      interruptor().click(); // volver a encender: no queda nada de lo escrito
      harness.detectChanges();
      expect(campo('nombre')!.value).toBe('');
      expect(campo('email')!.value).toBe('');
    });

    it('con el interruptor activo se guardan los datos; con un correo inválido no deja guardar', async () => {
      await open('/avistamiento');
      elegirReporte('RU-001');
      await pickOnMap();
      interruptor().click();
      harness.detectChanges();
      const submit = field<HTMLButtonElement>('button[type=submit]');

      type(campo('email')!, 'no-es-un-correo');
      harness.detectChanges();
      expect(submit.disabled).toBe(true);

      type(campo('nombre')!, 'Ana');
      type(campo('apellidoPaterno')!, 'López');
      type(campo('apellidoMaterno')!, 'Soto');
      type(campo('telefono')!, '55 1234 5678');
      type(campo('email')!, 'ana@email.com');
      type(campo('direccion')!, 'Calle Hidalgo 25');
      harness.detectChanges();
      expect(submit.disabled).toBe(false);

      field('form').dispatchEvent(new Event('submit'));
      harness.detectChanges();
      const [guardado] = TestBed.inject(ReporteService).porId(1)!.avistamientos;
      expect(guardado).toMatchObject({
        nombre: 'Ana',
        apellidoPaterno: 'López',
        apellidoMaterno: 'Soto',
        telefono: '55 1234 5678',
        email: 'ana@email.com',
        direccion: 'Calle Hidalgo 25',
      });
    });

    it('con el interruptor apagado no se guarda ningún dato personal, aunque se hubieran escrito antes', async () => {
      await open('/avistamiento');
      elegirReporte('RU-001');
      await pickOnMap();
      interruptor().click();
      harness.detectChanges();
      type(campo('nombre')!, 'Ana');
      type(campo('telefono')!, '55 1234 5678');
      interruptor().click(); // se arrepiente
      harness.detectChanges();

      field('form').dispatchEvent(new Event('submit'));
      harness.detectChanges();
      const [guardado] = TestBed.inject(ReporteService).porId(1)!.avistamientos;
      expect(guardado).toMatchObject({
        nombre: null,
        apellidoPaterno: null,
        apellidoMaterno: null,
        telefono: null,
        email: null,
        direccion: null,
      });
    });
  });

  it('avistamiento: al elegir un reporte activo el mapa muestra su último lugar visto en rojo', async () => {
    await open('/avistamiento');
    expect(el.querySelector('.leaflet-container')).toBeNull(); // el mapa aparece con el resto del formulario

    elegirReporte('RU-001');
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(el.querySelectorAll('.rupe-dot-rojo')).toHaveLength(1);
    });
    expect(el.querySelector('.leaflet-tooltip')?.textContent).toBe(
      'Último lugar visto · 15/11/2026 18:30',
    ); // con la fecha y hora
    expect(el.querySelector('.leyenda')?.textContent).toContain(
      'Último lugar donde se vio a la mascota',
    );
    expect(el.querySelector('.rupe-dot-azul')).toBeNull();

    await pickOnMap(); // el lugar del avistamiento se marca en azul, sin quitar el rojo
    expect(el.querySelectorAll('.rupe-dot-rojo')).toHaveLength(1);
    expect(el.querySelectorAll('.rupe-dot-azul')).toHaveLength(1);

    elegirReporte('RU-002'); // otro reporte activo: la referencia cambia, sigue habiendo un solo punto rojo
    await new Promise((resolve) => setTimeout(resolve));
    harness.detectChanges();
    expect(el.querySelectorAll('.rupe-dot-rojo')).toHaveLength(1);
    expect(visibleText(el)).not.toMatch(COORDENADA);
  });

  describe('inicio: mapa de reportes activos y carrusel', () => {
    const puntos = () => Array.from(el.querySelectorAll<HTMLElement>('.rupe-punto-reporte'));
    const tarjetas = () => Array.from(el.querySelectorAll<HTMLElement>('.slide'));
    const activa = () => el.querySelector('.slide.activa');
    const boton = (etiqueta: string) =>
      el.querySelector<HTMLButtonElement>(`button[aria-label="${etiqueta}"]`)!;
    const clic = (e: Element) => e.dispatchEvent(new MouseEvent('click', { bubbles: true }));

    async function abrirInicio() {
      await open('/');
      await vi.waitFor(() => {
        harness.detectChanges();
        expect(puntos()).toHaveLength(2);
      });
    }

    it('muestra un punto rojo por reporte activo y, debajo, un carrusel ordenado por folio', async () => {
      await abrirInicio();
      expect(el.querySelector('app-reports-map')).not.toBeNull();
      expect(tarjetas().map((t) => t.querySelector('h3')?.textContent?.trim())).toEqual([
        'Max',
        'Luna',
      ]);
      expect(tarjetas().map((t) => t.getAttribute('aria-label'))).toEqual([
        'RU-001, 1 de 2',
        'RU-002, 2 de 2',
      ]);
      expect(activa()?.getAttribute('aria-label')).toContain('RU-001'); // el primero está al frente
      expect(el.querySelector('.contador')?.textContent).toContain('RU-001 · 1 de 2');
      expect(puntos()[0].classList.contains('seleccionado')).toBe(true); // y su punto está resaltado
      // El mapa va antes que el carrusel.
      const mapa = el.querySelector('app-reports-map')!;
      const carrusel = el.querySelector('.carrusel')!;
      expect(
        mapa.compareDocumentPosition(carrusel) & Node.DOCUMENT_POSITION_FOLLOWING,
      ).toBeTruthy();
    });

    it('al hacer clic en un punto rojo, ese reporte pasa al frente del carrusel', async () => {
      await abrirInicio();
      clic(puntos()[1]); // RU-002
      harness.detectChanges();

      expect(activa()?.getAttribute('aria-label')).toContain('RU-002');
      expect(el.querySelector<HTMLElement>('.track')!.style.getPropertyValue('--i')).toBe('1');
      expect(el.querySelector('.contador')?.textContent).toContain('RU-002 · 2 de 2');
      expect(puntos().map((p) => p.classList.contains('seleccionado'))).toEqual([false, true]);

      clic(puntos()[0]);
      harness.detectChanges();
      expect(activa()?.getAttribute('aria-label')).toContain('RU-001');
    });

    it('las flechas, los puntos de navegación y el teclado cambian de reporte; en los extremos la flecha se deshabilita', async () => {
      await abrirInicio();
      expect(boton('Reporte anterior').disabled).toBe(true);
      expect(boton('Reporte siguiente').disabled).toBe(false);

      boton('Reporte siguiente').click();
      harness.detectChanges();
      expect(activa()?.getAttribute('aria-label')).toContain('RU-002');
      expect(boton('Reporte siguiente').disabled).toBe(true);
      expect(puntos()[1].classList.contains('seleccionado')).toBe(true); // el mapa sigue al carrusel

      boton('Reporte anterior').click();
      harness.detectChanges();
      expect(activa()?.getAttribute('aria-label')).toContain('RU-001');

      boton('Ver el reporte RU-002 (Luna)').click(); // punto de navegación
      harness.detectChanges();
      expect(activa()?.getAttribute('aria-label')).toContain('RU-002');
      expect(boton('Ver el reporte RU-002 (Luna)').getAttribute('aria-current')).toBe('true');

      const viewport = el.querySelector('.viewport')!;
      viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowLeft', bubbles: true }));
      harness.detectChanges();
      expect(activa()?.getAttribute('aria-label')).toContain('RU-001');
      viewport.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true }));
      harness.detectChanges();
      expect(activa()?.getAttribute('aria-label')).toContain('RU-002');
    });

    it('un clic en una tarjeta que no está al frente la trae al frente; deslizar también cambia de reporte', async () => {
      await abrirInicio();
      clic(tarjetas()[1]);
      harness.detectChanges();
      expect(activa()?.getAttribute('aria-label')).toContain('RU-002');

      const viewport = el.querySelector('.viewport')!;
      const evento = (tipo: string, x: number) =>
        new MouseEvent(tipo, { clientX: x, bubbles: true });
      viewport.dispatchEvent(evento('pointerdown', 100));
      viewport.dispatchEvent(evento('pointerup', 300)); // desliza hacia la derecha: reporte anterior
      harness.detectChanges();
      expect(activa()?.getAttribute('aria-label')).toContain('RU-001');

      viewport.dispatchEvent(evento('pointerdown', 300));
      viewport.dispatchEvent(evento('pointerup', 290)); // movimiento muy corto: no cambia
      harness.detectChanges();
      expect(activa()?.getAttribute('aria-label')).toContain('RU-001');
    });

    it('si un reporte deja de estar activo desaparece del mapa y del carrusel, y el carrusel se ajusta', async () => {
      await abrirInicio();
      clic(puntos()[1]); // RU-002 al frente
      harness.detectChanges();

      TestBed.inject(ReporteService).cancelar(2);
      await vi.waitFor(() => {
        harness.detectChanges();
        expect(puntos()).toHaveLength(1);
      });
      expect(tarjetas()).toHaveLength(1);
      expect(activa()?.getAttribute('aria-label')).toContain('RU-001'); // el índice se ajustó al único reporte
      expect(boton('Reporte siguiente').disabled).toBe(true);
    });

    it('sin reportes activos no hay carrusel y se avisa', async () => {
      const reportes = TestBed.inject(ReporteService);
      reportes.cancelar(1);
      reportes.cancelar(2);
      await open('/');
      expect(el.querySelector('.carrusel')).toBeNull();
      expect(el.textContent).toContain('No hay mascotas extraviadas por ahora.');
      expect(el.querySelector('app-reports-map .leyenda')?.textContent).toContain(
        'No hay reportes activos',
      );
    });
  });

  it('avistamiento: al cambiar de reporte se quita el punto azul y se vuelve a pedir el lugar', async () => {
    await open('/avistamiento');
    elegirReporte('RU-001');
    const submit = field<HTMLButtonElement>('button[type=submit]');
    await pickOnMap();
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(el.querySelectorAll('.rupe-dot-azul')).toHaveLength(1);
    });
    expect(el.querySelector('.direccion-campo textarea')).not.toBeNull();
    expect(submit.disabled).toBe(false);

    elegirReporte('RU-002'); // otro reporte: el lugar del avistamiento anterior ya no vale
    harness.detectChanges();
    expect(el.querySelector('.rupe-dot-azul')).toBeNull();
    expect(el.querySelector('.direccion-campo')).toBeNull(); // la dirección se fue con el punto
    expect(submit.disabled).toBe(true); // falta elegir el lugar
    await vi.waitFor(() => {
      harness.detectChanges();
      expect(Array.from(el.querySelectorAll('.leaflet-tooltip')).map((t) => t.textContent)).toEqual(
        [
          'Último lugar visto · 17/11/2026 09:15', // la etiqueta sigue al reporte nuevo
        ],
      );
    });
    expect(el.querySelectorAll('.rupe-dot-rojo')).toHaveLength(1);

    await pickOnMap(); // se vuelve a elegir el lugar para este reporte
    expect(el.querySelectorAll('.rupe-dot-azul')).toHaveLength(1);
    elegirReporte('RU-002'); // volver a elegir el mismo reporte no lo borra
    harness.detectChanges();
    expect(el.querySelectorAll('.rupe-dot-azul')).toHaveLength(1);
    expect(submit.disabled).toBe(false);
  });
});
