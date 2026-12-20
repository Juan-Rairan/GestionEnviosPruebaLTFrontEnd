export function digitoVerificacion(numero: string): number {
  const factores = [41, 37, 29, 23, 19, 17, 13, 7, 3];
  const residuo = factores.reduce((suma, factor, indice) => suma + Number(numero[indice]) * factor, 0) % 11;
  return residuo < 2 ? residuo : 11 - residuo;
}
