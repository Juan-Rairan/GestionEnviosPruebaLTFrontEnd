import { Injectable, inject } from '@angular/core';
import { ClientePortal } from '@compartido/comunicacion/contratos';
import { ElementoCatalogo } from '@compartido/formatos';

import type { PaginaVentas } from '../utils/interfaces/ventas.interface';

@Injectable({ providedIn: 'root' })
export class VentasApi {
  private readonly cliente = inject(ClientePortal);

  obtenerCiudades(): Promise<ElementoCatalogo[]> {
    return this.cliente.consultar('obtenerCiudades');
  }

  obtenerVentas(pagina: number, filtros: Record<string, string>): Promise<PaginaVentas> {
    const parametros = new URLSearchParams({ pagina: String(pagina), tamanoPagina: '10' });
    for (const [campo, valor] of Object.entries(filtros)) if (valor) parametros.set(campo, valor);
    return this.cliente.consultar(`reportes/obtenerReporteVentas?${parametros}`);
  }
}
