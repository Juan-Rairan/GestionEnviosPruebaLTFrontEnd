import { Injectable, inject } from '@angular/core';
import { ClientePortal, SolicitudDocumento } from '@app/utils/interfaces/portal.interface';
import type { ElementoCatalogo } from '@app/utils/formatos';
import type { Configuracion, Factura, Registro, Remesa, Venta } from '../utils/interfaces/envio.interface';

@Injectable({ providedIn: 'root' })
export class EnviosApi {
  private readonly cliente = inject(ClientePortal);

  obtenerCatalogos() {
    return Promise.all([
      this.cliente.consultar<ElementoCatalogo[]>('obtenerCiudades'),
      this.cliente.consultar<ElementoCatalogo[]>('obtenerTiposDocumento'),
      this.obtenerTarifas(),
    ]);
  }

  obtenerTarifas(): Promise<Configuracion> {
    return this.cliente.consultar<Configuracion>('obtenerParametrosTarifarios');
  }

  registrarEnvio(registro: Registro): Promise<Venta> {
    return this.cliente.enviar('envios/registrarEnvio', registro);
  }

  obtenerDocumento(solicitud: SolicitudDocumento): Promise<Remesa | Factura> {
    const accion = solicitud.tipo === 'remesa' ? 'obtenerRemesa' : 'obtenerFactura';
    return this.cliente.consultar(`envios/${accion}/${solicitud.numeroRemesa}`);
  }
}
