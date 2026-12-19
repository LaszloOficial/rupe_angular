import { TestBed } from '@angular/core/testing';
import { Foto, Mascota, Reporte } from '../models';
import { Ficha, ReportPrintService } from './report-print.service';
import { StaticMapService } from './static-map.service';

const foto = (id: number): Foto => ({
  id,
  mimeType: 'image/png',
  src: `data:image/png;base64,FOTO${id}`,
});

const mascota: Mascota = {
  id: 1,
  nombre: 'Max',
  sexo: 'Macho',
  fechaNacimiento: '2022-03-10',
  colorPrincipal: 'Dorado',
  colorSecundario: 'Blanco',
  descripcion: 'Collar azul',
  usuarioId: 2,
  razaId: 17,
  fotos: [foto(1), foto(2), foto(3)],
};
const reporte: Reporte = {
  id: 1,
  estado: 'Activo',
  fechaVistoUltimaVez: '2026-11-15T18:30',
  lugarVistoUltimaVez: { lat: 19.3467, lng: -99.1618 },
  direccionVistoUltimaVez: 'Av. Universidad 1000, Del Carmen, Coyoacán, C.P. 04100',
  recompensa: 500,
  mascotaId: 1,
  fechaCreacion: '2026-11-15T19:10',
  fechaModificacion: '2026-11-15T19:10',
  avistamientos: [
    {
      id: 1,
      fecha: '2026-11-16T08:00',
      lugar: { lat: 19.3512, lng: -99.1577 },
      direccionLugar: 'Calle Xola 500, Narvarte Poniente',
      nombre: null,
      apellidoPaterno: null,
      apellidoMaterno: null,
      telefono: null,
      email: null,
      direccion: null,
      observaciones: 'Cerca del parque',
      reporteId: 1,
      fechaCreacion: '2026-11-16T08:05',
      fotos: [foto(9)],
    },
  ],
};
const ficha: Ficha = { reporte, mascota, razaNombre: 'Labrador Retriever' };

describe('ReportPrintService', () => {
  let service: ReportPrintService;
  let win: {
    closed: boolean;
    document: {
      write: ReturnType<typeof vi.fn>;
      close: ReturnType<typeof vi.fn>;
      images: HTMLImageElement[];
    };
    focus: ReturnType<typeof vi.fn>;
    print: ReturnType<typeof vi.fn>;
  };
  let render: ReturnType<typeof vi.fn>;

  beforeEach(() => {
    render = vi.fn().mockResolvedValue({ url: 'data:image/png;base64,MAPA', dots: [] });
    TestBed.configureTestingModule({
      providers: [{ provide: StaticMapService, useValue: { render } }],
    });
    service = TestBed.inject(ReportPrintService);
    win = {
      closed: false,
      document: { write: vi.fn(), close: vi.fn(), images: [] },
      focus: vi.fn(),
      print: vi.fn(),
    };
    vi.spyOn(window, 'open').mockReturnValue(win as unknown as Window);
  });
  afterEach(() => vi.restoreAllMocks());

  async function generarHtml(): Promise<string> {
    expect(service.print(ficha)).toBe(true);
    await vi.waitFor(() => expect(win.print).toHaveBeenCalled());
    return win.document.write.mock.calls[0][0] as string;
  }

  it('incluye todas las fotografías: la principal grande, el resto en galería, y las de los avistamientos', async () => {
    const html = await generarHtml();
    for (const id of [1, 2, 3, 9]) expect(html).toContain(`FOTO${id}`);
    expect(html).toMatch(/<img class="main-photo" src="data:image\/png;base64,FOTO1"/);
    expect(html).toContain('Más fotografías de Max');
    expect(html).toContain('.main-photo{width:240px;height:200px');
    expect(html.match(/FOTO1"/g)).toHaveLength(1); // la principal no se repite en la galería
  });

  it('incluye el mapa con punto rojo (último lugar) y azul (avistamientos), con leyenda', async () => {
    const html = await generarHtml();
    const [marcadores, opciones] = render.mock.calls[0];
    expect(marcadores.map((m: { tipo: string }) => m.tipo)).toEqual(['avistamiento', 'ultimo']);
    expect(opciones).toMatchObject({ width: 380, maxZoom: 15 });
    expect(html).toContain('class="map" src="data:image/png;base64,MAPA"');
    expect(html).toContain('Último lugar visto');
    expect(html).toContain('background:#e5252a');
    expect(html).toContain('background:#2f7df6');
  });

  it('no muestra latitud ni longitud en ninguna parte', async () => {
    const html = await generarHtml();
    expect(html).not.toContain('Coordenadas');
    expect(html).not.toMatch(/19\.3[45]/);
    expect(html).not.toMatch(/99\.1[56]/);
  });

  it('el contenido del QR tampoco lleva coordenadas', () => {
    const payload = (service as unknown as { payload(f: Ficha, a: boolean): string }).payload(
      ficha,
      true,
    );
    const datos = JSON.parse(payload);
    expect(datos).not.toHaveProperty('lugar');
    expect(payload).not.toMatch(/19\.3|99\.1/);
    expect(datos).toMatchObject({ folio: 'RU-001', mascota: 'Max', recompensa: 500 });
  });

  it('si el mapa no se puede generar, imprime igual sin él', async () => {
    render.mockRejectedValue(new Error('sin red'));
    const html = await generarHtml();
    expect(html).not.toContain('class="map"');
    expect(html).toContain('Visto por última vez');
  });

  it('devuelve false si el navegador bloquea la ventana emergente', () => {
    vi.spyOn(window, 'open').mockReturnValue(null);
    expect(service.print(ficha)).toBe(false);
  });

  it('muestra las direcciones aproximadas del último lugar visto y de los avistamientos', async () => {
    const html = await generarHtml();
    expect(html).toContain('<b>Lugar:</b> Av. Universidad 1000, Del Carmen, Coyoacán, C.P. 04100');
    expect(html).toContain('Calle Xola 500, Narvarte Poniente');
  });

  it('el QR lleva la dirección, no coordenadas', () => {
    const datos = JSON.parse(
      (service as unknown as { payload(f: Ficha, a: boolean): string }).payload(ficha, true),
    );
    expect(datos.direccion).toBe('Av. Universidad 1000, Del Carmen, Coyoacán, C.P. 04100');
    expect(datos.avistamientos[0].direccion).toBe('Calle Xola 500, Narvarte Poniente');
  });
});
