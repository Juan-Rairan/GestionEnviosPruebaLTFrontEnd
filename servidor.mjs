import express from 'express';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { resolve } from 'node:path';

const portal = express();
const remotos = { autenticacion: 4201, admision: 4202, reportes: 4203 };
const carpeta = (nombre) => resolve('dist', nombre, 'browser');

for (const [nombre, puerto] of Object.entries(remotos)) {
  const remoto = express();
  remoto.use((solicitud, respuesta, continuar) => {
    respuesta.set('Access-Control-Allow-Origin', 'http://localhost:4200');
    respuesta.set('Cache-Control', 'no-store');
    continuar();
  });
  remoto.use(express.static(carpeta(nombre)));
  remoto.listen(puerto, 'localhost');
}

portal.use(
  createProxyMiddleware({
    pathFilter: '/api/v1/**',
    target: process.env.API_ENVIOS ?? 'http://localhost:5100',
    changeOrigin: true,
  }),
);
portal.use(express.static(carpeta('orquestador')));
portal.get('/{*ruta}', (solicitud, respuesta) =>
  respuesta.sendFile(resolve(carpeta('orquestador'), 'index.html')),
);
portal.listen(4200, 'localhost', () => console.log('Gestión de envíos: http://localhost:4200'));
