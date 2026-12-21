import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { autenticarSolicitud, manejarErrores, Sesion } from './sesion';

describe('Sesión e interceptores HTTP', () => {
  const entrada = '/api/v1/autenticacion/iniciarSesion';
  const renovacion = '/api/v1/autenticacion/renovarSesion';
  const noAutorizado = { status: 401, statusText: 'Unauthorized' };
  let http: HttpTestingController;
  let sesion: Sesion;

  function acceso(tokenAcceso: string, duracion = 900000, limite = 28800000) {
    return {
      resultado: {
        usuario: 'operador',
        roles: ['Operador'],
        tokenAcceso,
        expiracion: new Date(Date.now() + duracion).toISOString(),
        expiracionSesion: new Date(Date.now() + limite).toISOString(),
      },
    };
  }

  async function ingresar(duracion = 900000, limite = 28800000): Promise<void> {
    const inicio = sesion.iniciarSesion('operador', 'clave de prueba');
    const solicitud = http.expectOne({ method: 'POST', url: entrada });
    expect(solicitud.request.headers.has('Authorization')).toBe(false);
    solicitud.flush(acceso('inicial', duracion, limite));
    await inicio;
  }

  beforeEach(() => {
    vi.useFakeTimers({ toFake: ['Date', 'setTimeout', 'clearTimeout'] });
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([manejarErrores, autenticarSolicitud])),
        provideHttpClientTesting(),
      ],
    });
    http = TestBed.inject(HttpTestingController);
    sesion = TestBed.inject(Sesion);
  });

  afterEach(() => {
    vi.useRealTimers();
    sessionStorage.clear();
    http.verify();
  });

  it('envía Bearer a la API, no almacena el JWT en el navegador y devuelve el resultado', async () => {
    await ingresar();
    const envio = sesion.enviar('envios/cotizarEnvio', { peso: 4 });
    const peticion = http.expectOne({ method: 'POST', url: '/api/v1/envios/cotizarEnvio' });
    expect(peticion.request.headers.get('Authorization')).toBe('Bearer inicial');
    expect(peticion.request.body).toEqual({ peso: 4 });
    expect(JSON.stringify(sessionStorage)).not.toContain('inicial');
    expect(JSON.stringify(localStorage)).not.toContain('inicial');
    peticion.flush({ resultado: { volumen: 0.024 } });
    await expect(envio).resolves.toEqual({ volumen: 0.024 });
  });

  it('coordina una sola renovación para dos respuestas 401 concurrentes y reintenta con el nuevo acceso', async () => {
    await ingresar();
    const solicitudes = Promise.all([
      sesion.consultar('obtenerCiudades'),
      sesion.consultar('obtenerTiposDocumento'),
    ]);
    const rutas = ['/api/v1/obtenerCiudades', '/api/v1/obtenerTiposDocumento'];
    for (const ruta of rutas) http.expectOne(ruta).flush({}, noAutorizado);
    const renovar = http.expectOne(renovacion);
    expect(renovar.request.headers.has('Authorization')).toBe(false);
    renovar.flush(acceso('renovado'));
    await vi.advanceTimersByTimeAsync(0);
    for (const ruta of rutas) {
      const reintento = http.expectOne(ruta);
      expect(reintento.request.headers.get('Authorization')).toBe('Bearer renovado');
      reintento.flush({ resultado: [] });
    }
    await expect(solicitudes).resolves.toEqual([[], []]);
    expect(sesion.vencida()).toBe(false);
  });

  it('avisa que la sesión venció aunque el operador no pulse ningún botón', async () => {
    await ingresar();
    await vi.advanceTimersByTimeAsync(899999);
    http.expectNone(renovacion);
    await vi.advanceTimersByTimeAsync(1);
    http.expectOne(renovacion).flush({ detail: 'Se requiere una sesión válida.' }, noAutorizado);
    await vi.advanceTimersByTimeAsync(0);
    expect(sesion.vencida()).toBe(true);
    expect(sesion.token()).toBeUndefined();
    expect(sessionStorage.getItem('senda:sesion')).toBeNull();
    sesion.aceptarVencimiento();
    expect(sesion.vencida()).toBe(false);
  });

  it('respeta el vencimiento absoluto aunque el JWT termine una fracción de segundo antes', async () => {
    await ingresar(1000, 1500);
    await vi.advanceTimersByTimeAsync(1000);
    expect(sesion.vencida()).toBe(false);
    await vi.advanceTimersByTimeAsync(500);
    expect(sesion.vencida()).toBe(true);
    http.expectNone(renovacion);
  });

  it('distingue una interrupción temporal de una sesión inválida y reintenta al recuperar conexión', async () => {
    await ingresar(1000);
    window.dispatchEvent(new Event('focus'));
    await vi.advanceTimersByTimeAsync(1000);
    http.expectOne(renovacion).error(new ProgressEvent('error'));
    await vi.advanceTimersByTimeAsync(0);
    expect(sesion.vencida()).toBe(false);
    window.dispatchEvent(new Event('online'));
    http.expectOne(renovacion).flush(acceso('recuperado'));
    await vi.advanceTimersByTimeAsync(0);
    expect(sesion.token()).toBe('recuperado');
  });

  it('conserva el error de renovación sin reemplazarlo por un mensaje de conexión', async () => {
    await ingresar();
    const consulta = sesion.consultar('obtenerCiudades');
    http.expectOne('/api/v1/obtenerCiudades').flush({}, noAutorizado);
    http.expectOne(renovacion).flush({ errores: ['La sesión venció.'] }, noAutorizado);
    await expect(consulta).rejects.toMatchObject({ estado: 401, message: 'La sesión venció.' });
    expect(sesion.vencida()).toBe(true);
  });

  it('no entra en un ciclo de renovación si el segundo intento también recibe 401', async () => {
    await ingresar();
    const consulta = sesion.consultar('obtenerCiudades');
    http.expectOne('/api/v1/obtenerCiudades').flush({}, noAutorizado);
    http.expectOne(renovacion).flush(acceso('nuevo'));
    await vi.advanceTimersByTimeAsync(0);
    http.expectOne('/api/v1/obtenerCiudades').flush({ detail: 'Sesión inválida' }, noAutorizado);
    await expect(consulta).rejects.toMatchObject({ estado: 401 });
    expect(sesion.vencida()).toBe(true);
  });

  it('no renueva ni cierra la sesión al recibir un 403', async () => {
    await ingresar();
    const consulta = sesion.consultar('reportes/obtenerReporteVentas');
    http
      .expectOne('/api/v1/reportes/obtenerReporteVentas')
      .flush({ detail: 'Sin permisos' }, { status: 403, statusText: 'Forbidden' });
    await expect(consulta).rejects.toMatchObject({ estado: 403, message: 'Sin permisos' });
    expect(sesion.usuario()).toBe('operador');
    expect(sesion.esCoordinador()).toBe(false);
  });

  it('restaura los permisos desde el servidor solo cuando había una sesión', async () => {
    await sesion.restaurarSesion();
    http.expectNone(renovacion);
    sessionStorage.setItem('senda:sesion', 'activa');
    const restaurar = sesion.restaurarSesion();
    const respuesta = acceso('restaurado');
    respuesta.resultado.roles = ['Coordinador'];
    http.expectOne(renovacion).flush(respuesta);
    await restaurar;
    expect(sesion.esCoordinador()).toBe(true);
  });

  it('al cerrar voluntariamente cancela el temporizador y evita la alerta de vencimiento', async () => {
    await ingresar();
    const cierre = sesion.cerrarSesion();
    await vi.advanceTimersByTimeAsync(0);
    http.expectOne('/api/v1/autenticacion/cerrarSesion').flush({ resultado: true });
    await cierre;
    await vi.advanceTimersByTimeAsync(900000);
    window.dispatchEvent(new Event('focus'));
    expect(sesion.usuario()).toBeUndefined();
    expect(sesion.vencida()).toBe(false);
    http.expectNone(renovacion);
  });
});
