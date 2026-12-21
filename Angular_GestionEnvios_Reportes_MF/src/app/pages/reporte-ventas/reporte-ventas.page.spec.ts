import { ComponentFixture, TestBed } from '@angular/core/testing';
import { VentasApi } from '@app/api/ventas.api';
import type { PaginaVentas } from '@app/utils/interfaces/ventas.interface';
import { ReporteVentas } from './reporte-ventas.page';

describe('ReporteVentas', () => {
  const venta = {
    numeroRemesa: 1000001,
    numeroFactura: 1000025,
    fechaRegistro: '2026-12-20T03:00:00Z',
    ciudadOrigen: 'Medellín',
    direccionOrigen: 'Calle 1',
    ciudadDestino: 'Cali',
    direccionDestino: 'Calle 2',
    peso: 4,
    valorDeclarado: 80000,
    totalPagar: 54085.5,
  };
  const resultados: PaginaVentas = { pagina: 1, tamanoPagina: 10, totalRegistros: 1, ventas: [venta] };
  const obtenerVentas = vi.fn<VentasApi['obtenerVentas']>();
  const obtenerCiudades = vi.fn<VentasApi['obtenerCiudades']>();
  let fixture: ComponentFixture<ReporteVentas>;
  let pagina: ReporteVentas;

  beforeEach(() => {
    obtenerCiudades.mockReset().mockResolvedValue([{ codigo: '05001', nombre: 'Medellín' }]);
    obtenerVentas.mockReset().mockResolvedValue(resultados);
    TestBed.configureTestingModule({
      imports: [ReporteVentas],
      providers: [{ provide: VentasApi, useValue: { obtenerCiudades, obtenerVentas } }],
    });
    fixture = TestBed.createComponent(ReporteVentas);
    pagina = fixture.componentInstance;
  });

  async function mostrarPagina(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  it('muestra la ruta, la fecha local de Colombia y el importe con centavos', async () => {
    await mostrarPagina();
    const fila: HTMLElement = fixture.nativeElement.querySelector('tbody tr');
    for (const dato of ['1000001', 'Medellín', 'Calle 1', 'Cali', 'Calle 2', '4 kg', '54.085,50']) {
      expect(fila.textContent).toContain(dato);
    }
    expect(fila.querySelector('small')?.textContent).toContain('19');
    expect(pagina.ciudades()[0].codigo).toBe('05001');
  });

  it('mantiene los filtros aplicados al paginar y vuelve a la primera página al buscar', async () => {
    pagina.cambiarCiudad('origen', new CustomEvent('cambio', { detail: '05001' }));
    pagina.filtros.patchValue({ desde: '2026-12-01', hasta: '2026-12-20' });
    await pagina.consultar();
    pagina.filtros.controls.origen.setValue('11001');
    await pagina.consultar(2);
    expect(obtenerVentas).toHaveBeenLastCalledWith(
      2,
      expect.objectContaining({ origen: '05001', desde: '2026-12-01' }),
    );
    await pagina.consultar();
    expect(obtenerVentas).toHaveBeenLastCalledWith(1, expect.objectContaining({ origen: '11001' }));
  });

  it('no duplica peticiones durante una búsqueda pendiente', async () => {
    const consulta = pagina.consultar();
    expect(pagina.cargando()).toBe(true);
    await Promise.all([consulta, pagina.consultar(2)]);
    expect(obtenerVentas).toHaveBeenCalledOnce();
    expect(pagina.cargando()).toBe(false);
  });

  it.each([
    ['guía', 'remesa'],
    ['factura', 'factura'],
  ])('solicita imprimir %s por número de remesa', async (nombre, tipo) => {
    await mostrarPagina();
    const notificar = vi.fn();
    fixture.nativeElement.addEventListener('ENV_ABRIR_DOCUMENTO', notificar);
    fixture.nativeElement.querySelector(`button[aria-label="Imprimir ${nombre} 1000001"]`).click();
    expect(notificar).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({
        bubbles: true,
        composed: true,
        detail: { numeroRemesa: 1000001, tipo },
      }),
    );
  });

  it('distingue una página vacía de una consulta fallida', async () => {
    obtenerVentas.mockResolvedValueOnce({ ...resultados, totalRegistros: 0, ventas: [] });
    await mostrarPagina();
    expect(fixture.nativeElement.textContent).toContain('No se encontraron ventas');
    expect(pagina.error()).toBe('');
  });

  it('retira resultados anteriores cuando falla la consulta y permite reintentar', async () => {
    await pagina.consultar();
    obtenerVentas.mockRejectedValueOnce(new Error('Servicio no disponible'));
    await pagina.consultar();
    expect(pagina.pagina()).toBeNull();
    expect(pagina.error()).toBe('Servicio no disponible');
    expect(pagina.cargando()).toBe(false);
    await pagina.consultar();
    expect(pagina.error()).toBe('');
    expect(pagina.pagina()?.totalRegistros).toBe(1);
  });
});
