import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { inject, provideAppInitializer } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { createCustomElement } from '@angular/elements';
import { autenticarSolicitud, manejarErrores, Sesion } from '@app/seguridad/sesion';
import { BuscadorCatalogo } from '@app/components/buscador-catalogo/buscador-catalogo.component';
import { Portal } from './app/layout/portal/portal.component';
import { rutas } from './app/app.routes';

void bootstrapApplication(Portal, {
  providers: [
    provideRouter(rutas),
    provideHttpClient(withInterceptors([manejarErrores, autenticarSolicitud])),
    provideAppInitializer(() => inject(Sesion).restaurarSesion()),
  ],
}).then(({ injector }) => {
  customElements.define('env-buscador-catalogo', createCustomElement(BuscadorCatalogo, { injector }));
});
