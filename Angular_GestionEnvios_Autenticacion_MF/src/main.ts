import { ClientePortal } from '@compartido/comunicacion/contratos';
import { registrarElementos } from '@compartido/comunicacion/elementos';
import { IniciarSesion } from './app/pages/iniciar-sesion/iniciar-sesion.page';

export function registrar(cliente: ClientePortal): Promise<void> {
  return registrarElementos(cliente, { 'env-autenticacion': IniciarSesion });
}
