import { TestBed } from '@angular/core/testing';
import { NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;

  beforeEach(() => {
    vi.useFakeTimers();
    service = TestBed.inject(NotificationService);
  });
  afterEach(() => vi.useRealTimers());

  it('registra cada tipo de mensaje', () => {
    service.neutral('a');
    service.info('b');
    service.success('c');
    service.warning('d');
    expect(service.toasts().map((t) => t.kind)).toEqual(['neutral', 'info', 'success', 'warning']);
  });

  it('se cierra solo; los errores duran más que los éxitos', () => {
    service.success('ok');
    service.error('mal');
    vi.advanceTimersByTime(5000);
    expect(service.toasts().map((t) => t.kind)).toEqual(['error']);
    vi.advanceTimersByTime(4000);
    expect(service.toasts()).toHaveLength(0);
  });

  it('reemplaza un mensaje repetido en lugar de apilarlo', () => {
    service.success('Guardado');
    service.success('Guardado');
    expect(service.toasts()).toHaveLength(1);
  });

  it('muestra como máximo 4 mensajes y descarta los más antiguos', () => {
    ['1', '2', '3', '4', '5'].forEach((n) => service.info(n));
    expect(service.toasts().map((t) => t.text)).toEqual(['2', '3', '4', '5']);
  });

  it('pausa el cierre mientras se lee y lo reanuda después', () => {
    service.success('Leyendo');
    const { id } = service.toasts()[0];
    vi.advanceTimersByTime(3000);
    service.pause(id);
    vi.advanceTimersByTime(60_000);
    expect(service.toasts()).toHaveLength(1);
    service.resume(id);
    vi.advanceTimersByTime(2000);
    expect(service.toasts()).toHaveLength(0);
  });

  it('dismiss cierra el mensaje de inmediato', () => {
    service.warning('x');
    service.dismiss(service.toasts()[0].id);
    expect(service.toasts()).toHaveLength(0);
  });
});
