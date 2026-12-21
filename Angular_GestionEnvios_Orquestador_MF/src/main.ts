import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter, withDisabledInitialNavigation } from '@angular/router';
import { createCustomElement } from '@angular/elements';
import { autenticarSolicitud, manejarErrores } from '@app/seguridad/sesion';
import { BuscadorCatalogo } from '@app/components/buscador-catalogo/buscador-catalogo.component';
import { VistaCarga } from '@app/components/vista-carga/vista-carga.component';
import { Portal } from './app/layout/portal/portal.component';
import { rutas } from './app/app.routes';

void bootstrapApplication(Portal, {
  providers: [
    // Portal inicia la navegación una vez resuelta la sesión, sin bloquear la primera vista.
    provideRouter(rutas, withDisabledInitialNavigation()),
    provideHttpClient(withInterceptors([manejarErrores, autenticarSolicitud])),
  ],
}).then(({ injector }) => {
  customElements.define('env-carga', createCustomElement(VistaCarga, { injector }));
  customElements.define('env-buscador-catalogo', createCustomElement(BuscadorCatalogo, { injector }));
});
