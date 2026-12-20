import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { Sesion } from '@compartido/seguridad/sesion';
import { ContenedorRemoto } from './components/contenedor-remoto/contenedor-remoto.component';

const validarSesion: CanActivateFn = () => !!inject(Sesion).usuario() || inject(Router).parseUrl('/ingreso');
const validarCoordinador: CanActivateFn = () =>
  inject(Sesion).esCoordinador() || inject(Router).parseUrl('/admision');
const validarInvitado: CanActivateFn = () =>
  !inject(Sesion).usuario() || inject(Router).parseUrl('/admision');

export const rutas: Routes = [
  {
    path: 'ingreso',
    component: ContenedorRemoto,
    data: { remoto: 'autenticacion' },
    canActivate: [validarInvitado],
  },
  {
    path: 'admision',
    component: ContenedorRemoto,
    data: { remoto: 'admision' },
    canActivate: [validarSesion],
  },
  {
    path: 'reportes',
    component: ContenedorRemoto,
    data: { remoto: 'reportes' },
    canActivate: [validarSesion, validarCoordinador],
  },
  { path: '**', redirectTo: 'admision' },
];
