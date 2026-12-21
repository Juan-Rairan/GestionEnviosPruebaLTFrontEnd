import { createCustomElement } from '@angular/elements';
import { createApplication } from '@angular/platform-browser';
import { ClientePortal } from '@app/utils/interfaces/portal.interface';
import { RegistrarEnvio } from './app/pages/registrar-envio/registrar-envio.page';
import { DocumentoEnvio } from './app/components/documento-envio/documento-envio.component';

export async function registrar(cliente: ClientePortal): Promise<void> {
  if (customElements.get('env-admision')) return;
  const { injector } = await createApplication({
    providers: [{ provide: ClientePortal, useValue: cliente }],
  });
  customElements.define('env-admision', createCustomElement(RegistrarEnvio, { injector }));
  customElements.define('env-documento', createCustomElement(DocumentoEnvio, { injector }));
}
