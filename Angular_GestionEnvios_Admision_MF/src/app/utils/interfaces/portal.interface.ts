export abstract class ClientePortal {
  abstract consultar<T>(ruta: string): Promise<T>;
  abstract enviar<T>(ruta: string, datos: unknown): Promise<T>;
}

export type TipoDocumento = 'remesa' | 'factura';

export interface SolicitudDocumento {
  numeroRemesa: number;
  tipo: TipoDocumento;
}
