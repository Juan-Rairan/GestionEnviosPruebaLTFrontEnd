import { TestBed } from '@angular/core/testing';
import { ClientePortal } from '@app/utils/interfaces/portal.interface';
import { VentasApi } from './ventas.api';

describe('VentasApi', () => {
  const consultar = vi.fn();
  let api: VentasApi;

  beforeEach(() => {
    consultar.mockReset();
    TestBed.configureTestingModule({ providers: [{ provide: ClientePortal, useValue: { consultar } }] });
    api = TestBed.inject(VentasApi);
  });

  it('conserva los ceros del código DANE al consultar las ciudades', async () => {
    const ciudades = [{ codigo: '05001', nombre: 'Medellín' }];
    consultar.mockResolvedValue(ciudades);
    await expect(api.obtenerCiudades()).resolves.toEqual(ciudades);
    expect(consultar).toHaveBeenCalledWith('obtenerCiudades');
  });

  it('solicita la página al servidor y omite los filtros vacíos', async () => {
    await api.obtenerVentas(3, { origen: '05001', destino: '', desde: '2026-12-01', numeroRemesa: '' });
    const [ruta, consulta] = consultar.mock.calls[0][0].split('?');
    expect(ruta).toBe('reportes/obtenerReporteVentas');
    expect(Object.fromEntries(new URLSearchParams(consulta))).toEqual({
      pagina: '3',
      tamanoPagina: '10',
      origen: '05001',
      desde: '2026-12-01',
    });
  });
});
