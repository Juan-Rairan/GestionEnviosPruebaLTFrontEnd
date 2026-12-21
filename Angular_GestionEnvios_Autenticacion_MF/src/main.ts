import { createCustomElement } from '@angular/elements';
import { createApplication } from '@angular/platform-browser';
import { ClientePortal } from '@app/utils/interfaces/portal.interface';
import { IniciarSesion } from './app/pages/iniciar-sesion/iniciar-sesion.page';

export async function registrar(cliente: ClientePortal): Promise<void> {
  if (customElements.get('env-autenticacion')) return;
  const { injector } = await createApplication({
    providers: [{ provide: ClientePortal, useValue: cliente }],
  });
  customElements.define('env-autenticacion', createCustomElement(IniciarSesion, { injector }));
}
