import { TestBed } from '@angular/core/testing';
import { Sesion } from '@app/seguridad/sesion';
import { CargadorRemotos } from './cargador-remotos.service';

describe('CargadorRemotos', () => {
  let cargador: CargadorRemotos;
  const cargarManifiesto = vi.fn();

  beforeEach(() => {
    cargarManifiesto.mockReset();
    vi.stubGlobal('fetch', cargarManifiesto);
    TestBed.configureTestingModule({ providers: [{ provide: Sesion, useValue: {} }] });
    cargador = TestBed.inject(CargadorRemotos);
  });
  afterEach(() => {
    vi.unstubAllGlobals();
    document.head.querySelectorAll('link[href*="remoto-prueba"]').forEach((enlace) => enlace.remove());
  });

  it('comparte el manifiesto entre secciones y vuelve a consultarlo tras una descarga fallida', async () => {
    cargarManifiesto.mockResolvedValue({
      json: async () => ({ admision: 'http://[', reportes: 'http://[' }),
    });
    const cargas = await Promise.allSettled([cargador.cargar('admision'), cargador.cargar('reportes')]);
    expect(cargas.map((carga) => carga.status)).toEqual(['rejected', 'rejected']);
    expect(cargarManifiesto).toHaveBeenCalledTimes(1);
    await expect(cargador.cargar('reportes')).rejects.toThrow();
    expect(cargarManifiesto).toHaveBeenCalledTimes(2);
  });

  it('comparte la solicitud en curso y permite reintentar tras un error de red', async () => {
    cargarManifiesto
      .mockRejectedValueOnce(new Error('Sin conexión'))
      .mockRejectedValueOnce(new Error('Segundo intento'));
    const primera = cargador.cargar('admision');
    const segunda = cargador.cargar('admision');
    expect(primera).toBe(segunda);
    await expect(primera).rejects.toThrow('Sin conexión');
    await expect(cargador.cargar('admision')).rejects.toThrow('Segundo intento');
    expect(cargarManifiesto).toHaveBeenCalledTimes(2);
  });

  it('retira la hoja de estilos fallida del remoto para permitir una carga posterior', async () => {
    cargarManifiesto.mockResolvedValue({
      json: async () => ({ reportes: 'https://remoto-prueba.test/main.js' }),
    });
    const respuesta = expect(cargador.cargar('reportes')).rejects.toThrow();
    await vi.waitFor(() =>
      expect(
        document.head.querySelector('link[href="https://remoto-prueba.test/styles.css"]'),
      ).not.toBeNull(),
    );
    const enlace = document.head.querySelector('link[href="https://remoto-prueba.test/styles.css"]')!;
    enlace.dispatchEvent(new Event('error'));
    await respuesta;
    expect(enlace.isConnected).toBe(false);
  });
});
