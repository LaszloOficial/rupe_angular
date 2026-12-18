import { TestBed } from '@angular/core/testing';
import { EXIT_MS, NotificationService } from './notification.service';

describe('NotificationService', () => {
  let service: NotificationService;
  const visibles = () => service.toasts().filter((t) => !t.leaving);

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

  it('se cierra solo con una animación de salida; los errores duran más que los éxitos', () => {
    service.success('ok');
    service.error('mal');

    vi.advanceTimersByTime(5000);
    expect(service.toasts().find((t) => t.text === 'ok')?.leaving).toBe(true); // empieza a salir
    expect(service.toasts()).toHaveLength(2); // pero sigue en la lista mientras se anima
    vi.advanceTimersByTime(EXIT_MS);
    expect(service.toasts().map((t) => t.kind)).toEqual(['error']);

    vi.advanceTimersByTime(9000 - 5000 - EXIT_MS);
    expect(service.toasts()[0].leaving).toBe(true);
    vi.advanceTimersByTime(EXIT_MS);
    expect(service.toasts()).toHaveLength(0);
  });

  it('apila los mensajes, incluso los repetidos, en orden de llegada', () => {
    service.error('Credenciales incorrectas');
    service.error('Credenciales incorrectas');
    service.success('Listo');
    expect(service.toasts().map((t) => t.text)).toEqual([
      'Credenciales incorrectas',
      'Credenciales incorrectas',
      'Listo',
    ]);
  });

  it('muestra como máximo 5 mensajes: los más antiguos salen primero, con animación', () => {
    ['1', '2', '3', '4', '5', '6'].forEach((n) => service.info(n));
    expect(visibles().map((t) => t.text)).toEqual(['2', '3', '4', '5', '6']);
    expect(service.toasts().find((t) => t.text === '1')?.leaving).toBe(true);
    vi.advanceTimersByTime(EXIT_MS);
    expect(service.toasts().map((t) => t.text)).toEqual(['2', '3', '4', '5', '6']);
  });

  it('pausa el cierre mientras se lee y lo reanuda después', () => {
    service.success('Leyendo');
    const { id } = service.toasts()[0];
    vi.advanceTimersByTime(3000);
    service.pause(id);
    vi.advanceTimersByTime(60_000);
    expect(service.toasts()).toHaveLength(1);
    expect(service.toasts()[0].leaving).toBeUndefined();

    service.resume(id);
    vi.advanceTimersByTime(2000);
    expect(service.toasts()[0].leaving).toBe(true);
    vi.advanceTimersByTime(EXIT_MS);
    expect(service.toasts()).toHaveLength(0);
  });

  it('dismiss inicia la salida de inmediato y quita el mensaje al terminar la animación', () => {
    service.warning('x');
    const { id } = service.toasts()[0];
    service.dismiss(id);
    service.dismiss(id); // un segundo cierre no hace nada
    expect(service.toasts()[0].leaving).toBe(true);
    vi.advanceTimersByTime(EXIT_MS);
    expect(service.toasts()).toHaveLength(0);
  });
});
