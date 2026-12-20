import { Injectable, inject } from '@angular/core';
import { Sesion } from '@compartido/seguridad/sesion';
import type { ClientePortal } from '@compartido/comunicacion/contratos';

export type Remoto = 'autenticacion' | 'admision' | 'reportes';

interface ModuloRemoto {
  registrar(cliente: ClientePortal): Promise<void>;
}

@Injectable({ providedIn: 'root' })
export class CargadorRemotos {
  private readonly sesion = inject(Sesion);
  private readonly cargas = new Map<Remoto, Promise<void>>();

  cargar(nombre: Remoto): Promise<void> {
    const anterior = this.cargas.get(nombre);
    if (anterior) return anterior;
    const carga = this.registrar(nombre).catch((error: unknown) => {
      this.cargas.delete(nombre);
      throw error;
    });
    this.cargas.set(nombre, carga);
    return carga;
  }

  private async registrar(nombre: Remoto): Promise<void> {
    const respuesta = await fetch('/microfrontends.json', { signal: AbortSignal.timeout(10000) });
    const entradas: Record<Remoto, string> = await respuesta.json();
    const modulo: ModuloRemoto = await import(entradas[nombre]);
    await modulo.registrar(this.sesion);
  }
}
