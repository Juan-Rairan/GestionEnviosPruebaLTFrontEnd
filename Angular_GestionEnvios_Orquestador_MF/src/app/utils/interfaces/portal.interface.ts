export type TipoDocumento = 'remesa' | 'factura';
export interface SolicitudDocumento {
  numeroRemesa: number;
  tipo: TipoDocumento;
}

export interface ClientePortal {
  iniciarSesion(usuario: string, clave: string): Promise<void>;
  consultar<T>(ruta: string): Promise<T>;
  enviar<T>(ruta: string, datos: unknown): Promise<T>;
}
