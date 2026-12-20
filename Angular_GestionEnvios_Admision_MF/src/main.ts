import { ClientePortal } from '@compartido/comunicacion/contratos';
import { registrarElementos } from '@compartido/comunicacion/elementos';
import { RegistrarEnvio } from './app/pages/registrar-envio/registrar-envio.page';
import { DocumentoEnvio } from './app/components/documento-envio/documento-envio.component';

export function registrar(cliente: ClientePortal): Promise<void> {
  return registrarElementos(cliente, { 'env-admision': RegistrarEnvio, 'env-documento': DocumentoEnvio });
}
