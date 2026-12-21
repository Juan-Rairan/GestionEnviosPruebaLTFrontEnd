import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ClientePortal } from '@app/utils/interfaces/portal.interface';
import { RegistrarEnvio } from './registrar-envio.page';

describe('RegistrarEnvio', () => {
  const consultar = vi.fn();
  const enviar = vi.fn();
  const tarifas = {
    pesoBase: 5,
    tarifaBase: 45000,
    valorKilogramoAdicional: 2000,
    volumenMaximo: 1.2,
    valorDeclaradoMaximo: 1500000,
    tasaIva: 0.19,
    rangos: [{ hasta: 1500000, porcentaje: 0.01 }],
  };
  const persona = {
    primerNombre: 'Ana',
    primerApellido: 'Ruiz',
    numeroDocumento: '01234',
    codigoCiudad: '05001',
    direccion: 'Calle 1',
    telefono: '3000000000',
  };
  const medidas = { peso: '4', largo: '0.4', ancho: '0.3', alto: '0.2', valorDeclarado: '80000' };
  let fixture: ComponentFixture<RegistrarEnvio>;
  let pagina: RegistrarEnvio;

  beforeEach(async () => {
    consultar.mockReset().mockImplementation(async (ruta: string) => {
      if (ruta === 'obtenerCiudades') return [{ codigo: '05001', nombre: 'Medellín' }];
      if (ruta === 'obtenerTiposDocumento') return [{ codigo: 'CC', nombre: 'Cédula' }];
      if (ruta === 'obtenerParametrosTarifarios') return { version: 4, parametros: tarifas };
      throw new Error('Ruta desconocida');
    });
    enviar
      .mockReset()
      .mockResolvedValue({
        numeroRemesa: 1000001,
        numeroFactura: 1000035,
        liquidacion: { totalPagar: 54085.5 },
      });
    vi.spyOn(window, 'scrollTo').mockImplementation(() => undefined);
    TestBed.configureTestingModule({
      imports: [RegistrarEnvio],
      providers: [{ provide: ClientePortal, useValue: { consultar, enviar } }],
    });
    fixture = TestBed.createComponent(RegistrarEnvio);
    pagina = fixture.componentInstance;
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  });

  afterEach(() => {
    vi.restoreAllMocks();
  });

  function completarVenta(): void {
    pagina.remitente.patchValue(persona);
    pagina.destinatario.patchValue({
      ...persona,
      primerNombre: 'Marta',
      numeroDocumento: '43210',
      direccion: 'Calle 2',
    });
    pagina.medidas.setValue(medidas);
    fixture.detectChanges();
  }

  it('actualiza el volumen y el importe sin solicitar cotizaciones por cada cambio', () => {
    expect(pagina.estado.liquidacion()).toBeNull();
    completarVenta();
    expect(pagina.estado.volumen()).toBe(0.024);
    expect(pagina.estado.liquidacion()?.totalPagar).toBe(54085.5);
    pagina.medidas.controls.peso.setValue('5.50');
    fixture.detectChanges();
    expect(pagina.estado.liquidacion()?.valorBruto).toBe(47000);
    expect(consultar).toHaveBeenCalledTimes(3);
    expect(enviar).not.toHaveBeenCalled();
  });

  it('no envía datos incompletos y señala los campos pendientes', async () => {
    await pagina.confirmar();
    fixture.detectChanges();
    expect(pagina.remitente.controls.numeroDocumento.touched).toBe(true);
    expect(pagina.medidas.controls.peso.touched).toBe(true);
    expect(fixture.nativeElement.querySelector('[role="alert"]').textContent).toContain('Revisa');
    expect(enviar).not.toHaveBeenCalled();
  });

  it('bloquea 125 m³, permite 1,2 m³ y conserva los decimales de paquetes pequeños', async () => {
    completarVenta();
    pagina.medidas.patchValue({ largo: '5', ancho: '5', alto: '5' });
    fixture.detectChanges();
    expect(pagina.estado.restriccion()).toContain('125 m³');
    await pagina.confirmar();
    expect(enviar).not.toHaveBeenCalled();
    pagina.medidas.patchValue({ largo: '1.2', ancho: '1', alto: '1' });
    fixture.detectChanges();
    expect(pagina.estado.restriccion()).toBe('');
    pagina.medidas.patchValue({ largo: '0.05', ancho: '0.05', alto: '0.05' });
    fixture.detectChanges();
    expect(pagina.estado.volumen()).toBe(0.000125);
  });

  it('impide la venta con valor declarado superior al tope y permite corregirlo', async () => {
    completarVenta();
    pagina.medidas.controls.valorDeclarado.setValue('1500001');
    fixture.detectChanges();
    await pagina.confirmar();
    expect(enviar).not.toHaveBeenCalled();
    expect(pagina.estado.restriccion()).toContain('valor declarado');
    pagina.medidas.controls.valorDeclarado.setValue('1500000');
    fixture.detectChanges();
    expect(pagina.estado.restriccion()).toBe('');
  });

  it('registra una sola venta, envía la versión sin importes y permite preparar otro envío', async () => {
    completarVenta();
    await Promise.all([pagina.confirmar(), pagina.confirmar()]);
    await pagina.confirmar();
    expect(enviar).toHaveBeenCalledExactlyOnceWith('envios/registrarEnvio', {
      versionTarifas: 4,
      remitente: expect.objectContaining({ numeroDocumento: '01234' }),
      destinatario: expect.objectContaining({ direccion: 'Calle 2' }),
      paquete: { peso: 4, largo: 0.4, ancho: 0.3, alto: 0.2, valorDeclarado: 80000 },
    });
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('1000001');
    const abrir = vi.fn();
    fixture.nativeElement.addEventListener('ENV_ABRIR_DOCUMENTO', abrir);
    const botones: NodeListOf<HTMLButtonElement> = fixture.nativeElement.querySelectorAll('button');
    botones[0].click();
    botones[1].click();
    expect(abrir.mock.calls.map(([evento]) => evento.detail)).toEqual([
      { numeroRemesa: 1000001, tipo: 'remesa' },
      { numeroRemesa: 1000001, tipo: 'factura' },
    ]);
    pagina.nuevoEnvio();
    fixture.detectChanges();
    expect(pagina.estado.venta()).toBeNull();
    expect(pagina.estado.liquidacion()).toBeNull();
    expect(pagina.destinatario.controls.numeroDocumento.value).toBe('');
  });

  it('ante un 409 actualiza la tarifa sin cobrar hasta que el operador confirme otra vez', async () => {
    completarVenta();
    enviar.mockRejectedValueOnce(Object.assign(new Error('Tarifas modificadas'), { estado: 409 }));
    consultar
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce([])
      .mockResolvedValueOnce({ version: 5, parametros: { ...tarifas, tarifaBase: 50000 } });
    await pagina.confirmar();
    expect(pagina.estado.error()).toBe('Tarifas modificadas');
    expect(pagina.estado.liquidacion()?.totalPagar).toBe(60095);
    expect(pagina.estado.venta()).toBeNull();
    expect(enviar).toHaveBeenCalledOnce();
    await pagina.confirmar();
    expect(enviar).toHaveBeenLastCalledWith(
      'envios/registrarEnvio',
      expect.objectContaining({ versionTarifas: 5 }),
    );
  });

  it('conserva el formulario cuando la API rechaza la venta', async () => {
    completarVenta();
    enviar.mockRejectedValueOnce(new Error('Ciudad inactiva'));
    await pagina.confirmar();
    expect(pagina.estado.error()).toBe('Ciudad inactiva');
    expect(pagina.estado.ocupado()).toBe(false);
    expect(pagina.medidas.getRawValue()).toEqual(medidas);
  });
});
