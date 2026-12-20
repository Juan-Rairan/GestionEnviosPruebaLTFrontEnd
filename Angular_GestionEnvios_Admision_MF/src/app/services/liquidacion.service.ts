import Decimal from 'decimal.js';

import type { Liquidacion, Paquete, Tarifas } from '../utils/interfaces/liquidacion.interface';

export function calcularVolumen(paquete: Paquete): number {
  return new Decimal(paquete.largo).mul(paquete.ancho).mul(paquete.alto).toNumber();
}

export function calcularLiquidacion(paquete: Paquete, tarifas: Tarifas): Liquidacion | null {
  const rango = tarifas.rangos.find((tramo) => paquete.valorDeclarado <= tramo.hasta);
  if (!rango || paquete.peso <= 0 || paquete.valorDeclarado <= 0) return null;
  const adicionales = Decimal.max(0, new Decimal(paquete.peso).minus(tarifas.pesoBase)).round();
  const bruto = adicionales.mul(tarifas.valorKilogramoAdicional).plus(tarifas.tarifaBase).toDecimalPlaces(2);
  const recargo = bruto.mul(rango.porcentaje).toDecimalPlaces(2);
  const subtotal = bruto.plus(recargo);
  const iva = subtotal.mul(tarifas.tasaIva).toDecimalPlaces(2);
  return {
    valorBruto: bruto.toNumber(),
    porcentajeRecargo: rango.porcentaje,
    valorRecargo: recargo.toNumber(),
    subtotal: subtotal.toNumber(),
    porcentajeIva: tarifas.tasaIva,
    valorIva: iva.toNumber(),
    totalPagar: subtotal.plus(iva).toNumber(),
  };
}
