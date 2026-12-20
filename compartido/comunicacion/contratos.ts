export type TipoDocumento = 'remesa' | 'factura';
export interface SolicitudDocumento {
  numeroRemesa: number;
  tipo: TipoDocumento;
}

export interface Eventos {
  ENV_SESION_INICIADA: null;
  ENV_ABRIR_DOCUMENTO: SolicitudDocumento;
  ENV_CERRAR_DOCUMENTO: null;
}

export function emitirEvento<Accion extends keyof Eventos>(
  origen: HTMLElement,
  accion: Accion,
  datos: Eventos[Accion],
): void {
  origen.dispatchEvent(new CustomEvent(accion, { detail: datos, bubbles: true, composed: true }));
}

export abstract class ClientePortal {
  abstract iniciarSesion(usuario: string, clave: string): Promise<void>;
  abstract consultar<T>(ruta: string): Promise<T>;
  abstract enviar<T>(ruta: string, datos: unknown): Promise<T>;
}

export function obtenerMensaje(error: unknown): string {
  return error instanceof Error ? error.message : 'No fue posible completar la operación.';
}
