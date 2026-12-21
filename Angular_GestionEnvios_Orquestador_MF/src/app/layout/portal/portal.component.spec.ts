import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Sesion } from '@app/seguridad/sesion';
import { CargadorRemotos } from '@app/services/cargador-remotos.service';
import { Portal } from './portal.component';

describe('Portal', () => {
  const sesion = {
    usuario: signal<string | undefined>('operador'),
    esCoordinador: signal(false),
    vencida: signal(false),
    cerrarSesion: vi.fn(),
    aceptarVencimiento: vi.fn(),
  };
  let fixture: ComponentFixture<Portal>;
  let rutas: Router;

  beforeEach(() => {
    sesion.usuario.set('operador');
    sesion.esCoordinador.set(false);
    sesion.vencida.set(false);
    sesion.cerrarSesion.mockReset().mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      imports: [Portal],
      providers: [
        provideRouter([]),
        { provide: Sesion, useValue: sesion },
        { provide: CargadorRemotos, useValue: { cargar: async () => undefined } },
      ],
    });
    rutas = TestBed.inject(Router);
    vi.spyOn(rutas, 'navigateByUrl').mockResolvedValue(true);
    fixture = TestBed.createComponent(Portal);
    fixture.detectChanges();
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  function emitir(accion: string, detail: unknown): void {
    fixture.nativeElement
      .querySelector('main')
      .dispatchEvent(new CustomEvent(accion, { bubbles: true, composed: true, detail }));
    fixture.detectChanges();
  }

  it('lleva al operador a admisión después de iniciar sesión y muestra Reportes solo al coordinador', () => {
    emitir('ENV_SESION_INICIADA', null);
    expect(rutas.navigateByUrl).toHaveBeenCalledWith('/admision');
    expect(fixture.nativeElement.textContent).not.toContain('Reportes');
    sesion.esCoordinador.set(true);
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Reportes');
  });

  it('abre la factura por evento y vuelve a habilitar la pantalla al cerrar el visor', () => {
    const solicitud = { numeroRemesa: 1000001, tipo: 'factura' };
    emitir('ENV_ABRIR_DOCUMENTO', solicitud);
    expect(fixture.componentInstance.documento()).toEqual(solicitud);
    expect(fixture.nativeElement.querySelector('main').hasAttribute('inert')).toBe(true);
    emitir('ENV_CERRAR_DOCUMENTO', null);
    expect(fixture.nativeElement.querySelector('[aria-label="Vista previa"]')).toBeNull();
    expect(fixture.nativeElement.querySelector('main').hasAttribute('inert')).toBe(false);
  });

  it.each([null, { tipo: 'otro', numeroRemesa: 1000001 }, { tipo: 'remesa', numeroRemesa: 'texto' }])(
    'descarta eventos de documento inválidos: %j',
    (datos) => {
      emitir('ENV_ABRIR_DOCUMENTO', datos);
      expect(fixture.componentInstance.documento()).toBeNull();
    },
  );

  it('al vencer la sesión cierra el documento, muestra el aviso y reemplaza la ruta protegida', () => {
    const ventana: HTMLDialogElement = fixture.nativeElement.querySelector('dialog');
    const mostrar = vi.fn();
    ventana.showModal = mostrar;
    emitir('ENV_ABRIR_DOCUMENTO', { tipo: 'remesa', numeroRemesa: 1000001 });
    sesion.vencida.set(true);
    fixture.detectChanges();
    expect(mostrar).toHaveBeenCalledOnce();
    expect(fixture.componentInstance.documento()).toBeNull();
    expect(rutas.navigateByUrl).toHaveBeenCalledWith('/ingreso', { replaceUrl: true });
  });

  it('conserva la página al fallar el cierre y permite volver a intentarlo', async () => {
    sesion.cerrarSesion.mockRejectedValueOnce(new Error('Sin conexión'));
    await fixture.componentInstance.salir();
    expect(fixture.componentInstance.aviso()).toContain('No se pudo cerrar');
    expect(rutas.navigateByUrl).not.toHaveBeenCalled();
    await fixture.componentInstance.salir();
    expect(rutas.navigateByUrl).toHaveBeenCalledWith('/ingreso');
    expect(fixture.componentInstance.aviso()).toBe('');
  });
});
