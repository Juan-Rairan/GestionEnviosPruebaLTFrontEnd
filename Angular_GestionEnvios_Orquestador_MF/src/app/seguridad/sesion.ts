import { HttpClient, HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { DestroyRef, Injectable, computed, inject, signal } from '@angular/core';
import { catchError, firstValueFrom, from, switchMap, throwError } from 'rxjs';
import type { ClientePortal } from '@app/utils/interfaces/portal.interface';

interface Acceso {
  usuario: string;
  roles: string[];
  expiracion: string;
  expiracionSesion?: string;
}

interface Respuesta<T> {
  resultado: T;
}

export class ErrorSolicitud extends Error {
  constructor(
    public readonly estado: number,
    mensaje: string,
  ) {
    super(mensaje);
  }
}

const raiz = '/api/v1/';
const autenticacion = `${raiz}portal/`;

@Injectable({ providedIn: 'root' })
export class Sesion implements ClientePortal {
  private readonly http = inject(HttpClient);
  private readonly acceso = signal<Acceso | null>(null);
  private readonly sesionVencida = signal(false);
  readonly vencida = this.sesionVencida.asReadonly();
  private temporizador?: number;
  private renovacion?: Promise<void>;
  readonly usuario = computed(() => this.acceso()?.usuario);
  readonly esCoordinador = computed(() => this.acceso()?.roles.includes('Coordinador') ?? false);
  readonly perfil = this.acceso.asReadonly();

  constructor() {
    const verificar = () => this.verificarVigencia();
    document.addEventListener('visibilitychange', verificar);
    window.addEventListener('focus', verificar);
    window.addEventListener('online', verificar);
    inject(DestroyRef).onDestroy(() => {
      window.clearTimeout(this.temporizador);
      document.removeEventListener('visibilitychange', verificar);
      window.removeEventListener('focus', verificar);
      window.removeEventListener('online', verificar);
    });
  }

  async iniciarSesion(usuario: string, clave: string): Promise<void> {
    const respuesta = await firstValueFrom(
      this.http.post<Respuesta<Acceso>>(`${autenticacion}iniciarSesion`, { usuario, clave }),
    );
    this.sesionVencida.set(false);
    this.guardarAcceso(respuesta.resultado);
    sessionStorage.setItem('senda:sesion', 'activa');
  }

  async restaurarSesion(): Promise<void> {
    if (sessionStorage.getItem('senda:sesion')) {
      await this.renovarSesion().catch(() => undefined);
    }
  }

  private guardarAcceso(acceso: Acceso): void {
    this.acceso.set(acceso);
    this.programarVerificacion(Date.parse(acceso.expiracion));
  }

  private programarVerificacion(instante: number): void {
    window.clearTimeout(this.temporizador);
    this.temporizador = window.setTimeout(() => this.verificarVigencia(), Math.max(0, instante - Date.now()));
  }

  private verificarVigencia(): void {
    const acceso = this.acceso();
    if (!acceso) return;
    const ahora = Date.now();
    const limite = acceso.expiracionSesion ? Date.parse(acceso.expiracionSesion) : Infinity;
    if (ahora >= limite) {
      this.expirarSesion();
      return;
    }
    const vencimiento = Date.parse(acceso.expiracion);
    if (ahora < vencimiento) {
      this.programarVerificacion(vencimiento);
      return;
    }
    // El JWT se redondea a segundos, pero la sesión puede durar unos milisegundos más.
    if (limite - ahora < 1000) {
      this.programarVerificacion(limite);
      return;
    }
    if (Number.isFinite(limite)) this.programarVerificacion(limite);
    void this.renovarSesion().catch(() => {
      if (this.acceso() === acceso) this.programarVerificacion(Math.min(limite, Date.now() + 30000));
    });
  }

  renovarSesion(): Promise<void> {
    if (this.renovacion) return this.renovacion;
    const anterior = this.acceso();
    this.renovacion = firstValueFrom(
      this.http.post<Respuesta<Acceso>>(`${autenticacion}renovarSesion`, {}, { timeout: 10000 }),
    )
      .then(({ resultado }) => {
        if (this.acceso() !== anterior || (anterior && anterior.usuario !== resultado.usuario)) {
          throw new ErrorSolicitud(401, 'Tu sesión venció.');
        }
        this.guardarAcceso(resultado);
      })
      .catch((error: unknown) => {
        if (error instanceof ErrorSolicitud && error.estado === 401 && this.acceso() === anterior) {
          this.expirarSesion();
        }
        throw error;
      })
      .finally(() => {
        this.renovacion = undefined;
      });
    return this.renovacion;
  }

  async cerrarSesion(): Promise<void> {
    await this.renovacion?.catch(() => undefined);
    await firstValueFrom(this.http.post(`${autenticacion}cerrarSesion`, {}));
    this.limpiarSesion();
  }

  expirarSesion(): void {
    this.limpiarSesion();
    this.sesionVencida.set(true);
  }

  aceptarVencimiento(): void {
    this.sesionVencida.set(false);
  }

  private limpiarSesion(): void {
    window.clearTimeout(this.temporizador);
    this.acceso.set(null);
    sessionStorage.removeItem('senda:sesion');
  }

  async consultar<T>(ruta: string): Promise<T> {
    return (await firstValueFrom(this.http.get<Respuesta<T>>(raiz + ruta))).resultado;
  }

  async enviar<T>(ruta: string, datos: unknown): Promise<T> {
    return (await firstValueFrom(this.http.post<Respuesta<T>>(raiz + ruta, datos))).resultado;
  }
}

export const autenticarSolicitud: HttpInterceptorFn = (solicitud, continuar) => {
  if (!solicitud.url.startsWith(raiz)) return continuar(solicitud);
  const portal = solicitud.clone({ setHeaders: { 'X-Portal': '1' } });
  if (solicitud.url.startsWith(autenticacion)) return continuar(portal);
  const sesion = inject(Sesion);
  const anterior = sesion.perfil();
  // Otra pestaña puede haber cambiado la cuenta asociada a la cookie compartida.
  const peticion = portal.clone({ setHeaders: { 'X-Usuario-Portal': encodeURIComponent(anterior?.usuario ?? '') } });
  return continuar(peticion).pipe(
    catchError((error: HttpErrorResponse) => {
      if (error.status !== 401 || !anterior || anterior.usuario !== sesion.usuario()) return throwError(() => error);
      const renovar = anterior === sesion.perfil() ? sesion.renovarSesion() : Promise.resolve();
      return from(renovar).pipe(
        switchMap(() => continuar(peticion)),
        catchError((fallo: HttpErrorResponse) => {
          if (fallo.status === 401) sesion.expirarSesion();
          return throwError(() => fallo);
        }),
      );
    }),
  );
};

export const manejarErrores: HttpInterceptorFn = (solicitud, continuar) =>
  continuar(solicitud).pipe(
    catchError((error: HttpErrorResponse | ErrorSolicitud) => {
      if (error instanceof ErrorSolicitud) return throwError(() => error);
      const mensaje =
        error.error?.errores?.[0] ??
        error.error?.detail ??
        'No se pudo conectar con el servicio. Intenta de nuevo.';
      return throwError(() => new ErrorSolicitud(error.status, mensaje));
    }),
  );
