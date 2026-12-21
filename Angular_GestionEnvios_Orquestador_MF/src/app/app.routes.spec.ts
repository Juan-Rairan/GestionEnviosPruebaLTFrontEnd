import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { Sesion } from './seguridad/sesion';
import { rutas } from './app.routes';

describe('Protección de rutas', () => {
  it.each([
    [undefined, '/admision', '/ingreso'],
    [undefined, '/reportes', '/ingreso'],
    ['operador', '/reportes', '/admision'],
    ['operador', '/ingreso', '/admision'],
    ['coordinador', '/reportes', '/reportes'],
    ['coordinador', '/desconocida', '/admision'],
  ])('con usuario %s, resuelve %s como %s', async (usuario, solicitada, esperada) => {
    TestBed.configureTestingModule({
      providers: [
        provideRouter(rutas),
        {
          provide: Sesion,
          useValue: { usuario: () => usuario, esCoordinador: () => usuario === 'coordinador' },
        },
      ],
    });
    const navegador = TestBed.inject(Router);
    await navegador.navigateByUrl(solicitada);
    expect(navegador.url).toBe(esperada);
  });
});
