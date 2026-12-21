import { TestBed } from '@angular/core/testing';
import { EnviosApi } from '@app/api/envios.api';
import type { Configuracion } from '@app/utils/interfaces/envio.interface';
import { AdmisionEstado } from './admision.state';

describe('Actualización de tarifas durante la admisión', () => {
  const inicial: Configuracion = {
    version: 7,
    parametros: {
      tarifaBase: 45000,
      pesoBase: 5,
      valorKilogramoAdicional: 2000,
      tasaIva: 0.19,
      volumenMaximo: 1.2,
      valorDeclaradoMaximo: 1500000,
      rangos: [{ hasta: 1500000, porcentaje: 0.01 }],
    },
  };
  const actual = { version: 8, parametros: { ...inicial.parametros, tarifaBase: 50000 } };
  const obtenerTarifas = vi.fn<EnviosApi['obtenerTarifas']>();
  let estado: AdmisionEstado;

  beforeEach(async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval'] });
    vi.spyOn(document, 'hidden', 'get').mockReturnValue(false);
    obtenerTarifas.mockReset().mockResolvedValue(actual);
    TestBed.configureTestingModule({
      providers: [
        AdmisionEstado,
        {
          provide: EnviosApi,
          useValue: { obtenerTarifas, obtenerCatalogos: async () => [[], [], inicial] },
        },
      ],
    });
    estado = TestBed.inject(AdmisionEstado);
    await estado.cargarDatos();
    estado.paquete.set({ peso: 4, largo: 0.4, ancho: 0.3, alto: 0.2, valorDeclarado: 80000 });
  });

  afterEach(() => {
    TestBed.resetTestingModule();
    vi.restoreAllMocks();
    vi.useRealTimers();
  });

  it('recalcula sin editar el formulario y avisa solo si cambió la versión', async () => {
    obtenerTarifas.mockResolvedValueOnce({ ...inicial });
    await vi.advanceTimersByTimeAsync(5000);
    expect(estado.liquidacion()?.totalPagar).toBe(54085.5);
    expect(estado.avisoTarifa()).toBe('');
    await vi.advanceTimersByTimeAsync(5000);
    expect(estado.liquidacion()?.totalPagar).toBe(60095);
    expect(estado.configuracion()?.version).toBe(8);
    expect(estado.avisoTarifa()).toContain('nuevo total');
    expect(estado.volumen()).toBe(0.024);
  });

  it('pausa la consulta en segundo plano y consulta al volver a la pestaña', async () => {
    const oculta = vi.spyOn(document, 'hidden', 'get').mockReturnValue(true);
    await vi.advanceTimersByTimeAsync(10000);
    expect(obtenerTarifas).not.toHaveBeenCalled();
    oculta.mockReturnValue(false);
    document.dispatchEvent(new Event('visibilitychange'));
    await vi.advanceTimersByTimeAsync(0);
    expect(estado.configuracion()?.version).toBe(8);
  });

  it('no solapa consultas ni sobrescribe una versión posterior con una respuesta tardía', async () => {
    let resolver!: (configuracion: Configuracion) => void;
    obtenerTarifas.mockReturnValueOnce(
      new Promise<Configuracion>((completar) => {
        resolver = completar;
      }),
    );
    window.dispatchEvent(new Event('focus'));
    await vi.advanceTimersByTimeAsync(5000);
    expect(obtenerTarifas).toHaveBeenCalledOnce();
    estado.configuracion.set({ ...actual, version: 9 });
    resolver(actual);
    await vi.advanceTimersByTimeAsync(0);
    expect(estado.configuracion()?.version).toBe(9);
  });

  it('conserva la cotización si falla la red y vuelve a consultar en el siguiente intervalo', async () => {
    obtenerTarifas.mockRejectedValueOnce(new Error('Sin conexión'));
    await vi.advanceTimersByTimeAsync(5000);
    expect(estado.liquidacion()?.totalPagar).toBe(54085.5);
    await vi.advanceTimersByTimeAsync(5000);
    expect(estado.liquidacion()?.totalPagar).toBe(60095);
  });

  it('no consulta al guardar la venta ni después de salir de admisión', async () => {
    estado.ocupado.set(true);
    await vi.advanceTimersByTimeAsync(5000);
    estado.ocupado.set(false);
    TestBed.resetTestingModule();
    window.dispatchEvent(new Event('focus'));
    await vi.advanceTimersByTimeAsync(5000);
    expect(obtenerTarifas).not.toHaveBeenCalled();
  });
});
