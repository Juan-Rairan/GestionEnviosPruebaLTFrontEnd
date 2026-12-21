import { TestBed } from '@angular/core/testing';
import { ClientePortal } from '@app/utils/interfaces/portal.interface';
import { IniciarSesion } from './iniciar-sesion.page';

describe('IniciarSesion', () => {
  const iniciarSesion = vi.fn<ClientePortal['iniciarSesion']>();

  beforeEach(() => {
    iniciarSesion.mockReset().mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      imports: [IniciarSesion],
      providers: [{ provide: ClientePortal, useValue: { iniciarSesion } }],
    });
  });

  afterEach(() => localStorage.clear());

  it.each([
    ['', 'clave'],
    ['   ', 'clave'],
    ['operador', ''],
  ])('impide el ingreso con credenciales incompletas (caso %$)', async (usuario, clave) => {
    const fixture = TestBed.createComponent(IniciarSesion);
    fixture.componentInstance.formulario.patchValue({ usuario, clave });
    await fixture.componentInstance.ingresar();
    fixture.detectChanges();
    expect(iniciarSesion).not.toHaveBeenCalled();
    expect(fixture.nativeElement.querySelector('[role="alert"]')).not.toBeNull();
  });

  it('avisa al orquestador una sola vez y recuerda únicamente el usuario', async () => {
    const fixture = TestBed.createComponent(IniciarSesion);
    const pagina = fixture.componentInstance;
    const notificar = vi.fn();
    fixture.nativeElement.addEventListener('ENV_SESION_INICIADA', notificar);
    pagina.formulario.setValue({ usuario: '  operador  ', clave: 'clave de prueba', recordar: true });

    const solicitud = pagina.ingresar();
    fixture.detectChanges();
    expect(fixture.nativeElement.querySelector('button[type="submit"]').disabled).toBe(true);
    await Promise.all([solicitud, pagina.ingresar()]);

    expect(iniciarSesion).toHaveBeenCalledExactlyOnceWith('operador', 'clave de prueba');
    expect(notificar).toHaveBeenCalledExactlyOnceWith(
      expect.objectContaining({ bubbles: true, composed: true, detail: null }),
    );
    expect(localStorage.length).toBe(1);
    expect(localStorage.getItem('senda:usuario')).toBe('operador');
    expect(pagina.enviando()).toBe(false);
  });

  it('recupera el usuario guardado y permite olvidarlo sin guardar la contraseña', async () => {
    localStorage.setItem('senda:usuario', 'coordinador');
    const pagina = TestBed.createComponent(IniciarSesion).componentInstance;
    expect(pagina.formulario.getRawValue()).toEqual({ usuario: 'coordinador', clave: '', recordar: true });
    pagina.formulario.patchValue({ recordar: false, clave: 'prueba' });
    await pagina.ingresar();
    expect(localStorage.getItem('senda:usuario')).toBeNull();
  });

  it('muestra el rechazo de la API y permite corregir la clave sin navegar', async () => {
    iniciarSesion.mockRejectedValueOnce(new Error('Credenciales incorrectas'));
    const fixture = TestBed.createComponent(IniciarSesion);
    const notificar = vi.fn();
    fixture.nativeElement.addEventListener('ENV_SESION_INICIADA', notificar);
    const pagina = fixture.componentInstance;
    pagina.formulario.patchValue({ usuario: 'operador', clave: 'incorrecta' });
    await pagina.ingresar();
    fixture.detectChanges();
    expect(fixture.nativeElement.textContent).toContain('Credenciales incorrectas');
    expect(notificar).not.toHaveBeenCalled();
    expect(pagina.enviando()).toBe(false);
    pagina.formulario.controls.clave.setValue('corregida');
    await pagina.ingresar();
    expect(pagina.error()).toBe('');
    expect(notificar).toHaveBeenCalledOnce();
  });

  it('oculta la clave inicialmente y conserva su valor al alternar la visibilidad', () => {
    const fixture = TestBed.createComponent(IniciarSesion);
    fixture.componentInstance.formulario.controls.clave.setValue('prueba');
    fixture.detectChanges();
    const campo: HTMLInputElement = fixture.nativeElement.querySelector('#clave');
    const boton: HTMLButtonElement = fixture.nativeElement.querySelector('button[type="button"]');
    expect(campo.type).toBe('password');
    boton.click();
    fixture.detectChanges();
    expect(campo.type).toBe('text');
    boton.click();
    fixture.detectChanges();
    expect(campo.type).toBe('password');
    expect(campo.value).toBe('prueba');
  });
});
