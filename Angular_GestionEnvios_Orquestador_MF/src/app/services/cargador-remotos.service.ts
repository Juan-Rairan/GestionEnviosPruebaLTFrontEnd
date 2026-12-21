import { Injectable, inject } from '@angular/core';
import { Sesion } from '@app/seguridad/sesion';
import type { ClientePortal } from '@app/utils/interfaces/portal.interface';

export type Remoto = 'autenticacion' | 'admision' | 'reportes';

interface ModuloRemoto {
  registrar(cliente: ClientePortal): Promise<void>;
}

@Injectable({ providedIn: 'root' })
export class CargadorRemotos {
  private readonly sesion = inject(Sesion);
  private readonly cargas = new Map<Remoto, Promise<void>>();
  private manifiesto?: Promise<Record<Remoto, string>>;

  cargar(nombre: Remoto): Promise<void> {
    const anterior = this.cargas.get(nombre);
    if (anterior) return anterior;
    const carga = this.registrar(nombre).catch((error: unknown) => {
      this.cargas.delete(nombre);
      this.manifiesto = undefined;
      throw error;
    });
    this.cargas.set(nombre, carga);
    return carga;
  }

  private async registrar(nombre: Remoto): Promise<void> {
    this.manifiesto ??= fetch('/microfrontends.json', { signal: AbortSignal.timeout(10000) }).then(
      (respuesta) => respuesta.json(),
    );
    const entradas = await this.manifiesto;
    const entrada = new URL(entradas[nombre], document.baseURI);
    const [modulo]: [ModuloRemoto, void] = await Promise.all([
      import(/* @vite-ignore */ entrada.href),
      this.cargarEstilos(new URL('styles.css', entrada).href),
    ]);
    await modulo.registrar(this.sesion);
  }

  private cargarEstilos(url: string): Promise<void> {
    if (Array.from(document.styleSheets).some((hoja) => hoja.href === url)) return Promise.resolve();
    return new Promise((resolver, rechazar) => {
      const enlace = document.createElement('link');
      enlace.rel = 'stylesheet';
      enlace.href = url;
      enlace.onload = () => resolver();
      enlace.onerror = () => {
        enlace.remove();
        rechazar(new Error('No se pudieron cargar los estilos del microfrontend.'));
      };
      document.head.appendChild(enlace);
    });
  }
}
