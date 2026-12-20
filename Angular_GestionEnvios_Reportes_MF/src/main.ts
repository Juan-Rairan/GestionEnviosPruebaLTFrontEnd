import { ClientePortal } from '@compartido/comunicacion/contratos';
import { registrarElementos } from '@compartido/comunicacion/elementos';
import { ReporteVentas } from './app/pages/reporte-ventas/reporte-ventas.page';

export function registrar(cliente: ClientePortal): Promise<void> {
  return registrarElementos(cliente, { 'env-reportes': ReporteVentas });
}
