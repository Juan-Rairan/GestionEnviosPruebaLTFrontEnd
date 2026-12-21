import { createApplication } from '@angular/platform-browser';
import { createCustomElement } from '@angular/elements';
import { ClientePortal } from '@app/utils/interfaces/portal.interface';
import { ReporteVentas } from './app/pages/reporte-ventas/reporte-ventas.page';

export async function registrar(cliente: ClientePortal): Promise<void> {
  if (customElements.get('env-reportes')) return;
  const { injector } = await createApplication({
    providers: [{ provide: ClientePortal, useValue: cliente }],
  });
  customElements.define('env-reportes', createCustomElement(ReporteVentas, { injector }));
}
