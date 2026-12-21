export const pesos = new Intl.NumberFormat('es-CO', {
  style: 'currency',
  currency: 'COP',
  minimumFractionDigits: 2,
  maximumFractionDigits: 2,
}).format;

export const fechaColombia = new Intl.DateTimeFormat('es-CO', {
  dateStyle: 'medium',
  timeZone: 'America/Bogota',
});

export function obtenerMensaje(error: unknown): string {
  return error instanceof Error ? error.message : 'No fue posible consultar el reporte.';
}
