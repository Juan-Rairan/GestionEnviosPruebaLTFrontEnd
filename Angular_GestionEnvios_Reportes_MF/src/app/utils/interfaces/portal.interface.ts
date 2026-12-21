export abstract class ClientePortal {
  abstract consultar<T>(ruta: string): Promise<T>;
}

export interface ElementoCatalogo {
  codigo: string;
  nombre: string;
}

export type TipoDocumento = 'remesa' | 'factura';
