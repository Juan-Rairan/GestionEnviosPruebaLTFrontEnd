import { TestBed } from '@angular/core/testing';
import { ClientePortal } from '@app/utils/interfaces/portal.interface';
import { DocumentoEnvio } from './documento-envio.component';

describe('DocumentoEnvio', () => {
  const consultar = vi.fn();
  const venta = { numeroRemesa: 1000001, fechaRegistro: '2026-12-01T04:00:00Z' };
  const remitente = {
    razonSocial: 'Envíos S.A.S.',
    tipoDocumento: 'NIT',
    numeroDocumento: '900123456',
    digitoVerificacion: 8,
    ciudad: 'Medellín',
  };

  beforeEach(() => {
    consultar.mockReset();
    TestBed.configureTestingModule({
      imports: [DocumentoEnvio],
      providers: [{ provide: ClientePortal, useValue: { consultar } }],
    });
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  async function mostrar(tipo: 'factura' | 'remesa'): Promise<HTMLElement> {
    const fixture = TestBed.createComponent(DocumentoEnvio);
    fixture.componentRef.setInput('solicitud', { numeroRemesa: venta.numeroRemesa, tipo });
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    return fixture.nativeElement;
  }

  it('consulta la factura por remesa y muestra los importes históricos sin recalcularlos', async () => {
    consultar.mockResolvedValue({
      ...venta,
      numeroFactura: 1000099,
      titular: remitente,
      valorBruto: 30000,
      porcentajeRecargo: 0.02,
      valorRecargo: 600,
      subtotal: 30600,
      porcentajeIva: 0.05,
      valorIva: 1530,
      totalPagar: 32130,
    });
    const documento = await mostrar('factura');
    expect(consultar).toHaveBeenCalledExactlyOnceWith('envios/obtenerFactura/1000001');
    for (const texto of ['1000099', 'Envíos S.A.S.', '900123456-8', 'IVA 5%', '32.130,00'])
      expect(documento.textContent).toContain(texto);
  });

  it('muestra ambos participantes y el volumen completo en la guía e imprime al pulsar el botón', async () => {
    const imprimir = vi.spyOn(window, 'print').mockImplementation(() => undefined);
    consultar.mockResolvedValue({
      ...venta,
      remitente,
      destinatario: { primerNombre: 'Sara', primerApellido: 'Peña', ciudad: 'Cali' },
      peso: 4,
      largo: 0.4,
      ancho: 0.3,
      alto: 0.2,
      volumen: 0.024,
      valorDeclarado: 80000,
    });
    const documento = await mostrar('remesa');
    expect(consultar).toHaveBeenCalledExactlyOnceWith('envios/obtenerRemesa/1000001');
    for (const texto of ['Medellín', 'Cali', 'Peña', '0.024 m³', '80.000,00'])
      expect(documento.textContent).toContain(texto);
    expect(imprimir).not.toHaveBeenCalled();
    documento.querySelector('button')!.click();
    expect(imprimir).toHaveBeenCalledOnce();
  });

  it('evita imprimir si no se encuentra la remesa', async () => {
    consultar.mockRejectedValue(new Error('Remesa inexistente'));
    const documento = await mostrar('remesa');
    expect(documento.textContent).toContain('Remesa inexistente');
    expect(documento.querySelector('button')).toBeNull();
  });
});
