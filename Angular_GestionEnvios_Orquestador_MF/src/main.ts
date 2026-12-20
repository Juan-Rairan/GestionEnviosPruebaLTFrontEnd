import { provideHttpClient, withInterceptors } from '@angular/common/http';
import { inject, provideAppInitializer } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { provideRouter } from '@angular/router';
import { autenticarSolicitud, manejarErrores, Sesion } from '@compartido/seguridad/sesion';
import { Portal } from './app/layout/portal/portal.component';
import { rutas } from './app/app.routes';

void bootstrapApplication(Portal, {
  providers: [
    provideRouter(rutas),
    provideHttpClient(withInterceptors([manejarErrores, autenticarSolicitud])),
    provideAppInitializer(() => inject(Sesion).restaurarSesion()),
  ],
});
