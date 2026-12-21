export abstract class ClientePortal {
  abstract iniciarSesion(usuario: string, clave: string): Promise<void>;
}
