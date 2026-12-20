import { Type } from '@angular/core';
import { createCustomElement } from '@angular/elements';
import { createApplication } from '@angular/platform-browser';
import { ClientePortal } from './contratos';

export async function registrarElementos(
  cliente: ClientePortal,
  elementos: Record<string, Type<unknown>>,
): Promise<void> {
  const aplicacion = await createApplication({ providers: [{ provide: ClientePortal, useValue: cliente }] });
  for (const [etiqueta, componente] of Object.entries(elementos)) {
    if (!customElements.get(etiqueta)) {
      customElements.define(etiqueta, createCustomElement(componente, { injector: aplicacion.injector }));
    }
  }
}
