import { calcularLiquidacion, calcularVolumen } from './liquidacion.service';
import type { Tarifas } from '@app/utils/interfaces/liquidacion.interface';

describe('Liquidación de envíos', () => {
  const tarifas: Tarifas = {
    tarifaBase: 45000,
    pesoBase: 5,
    valorKilogramoAdicional: 2000,
    volumenMaximo: 1.2,
    valorDeclaradoMaximo: 1500000,
    tasaIva: 0.19,
    rangos: [
      { hasta: 100000, porcentaje: 0.01 },
      { hasta: 500000, porcentaje: 0.015 },
      { hasta: 750000, porcentaje: 0.025 },
      { hasta: 1000000, porcentaje: 0.03 },
      { hasta: 1500000, porcentaje: 0.04 },
    ],
  };
  const paquete = { peso: 4, largo: 0.4, ancho: 0.3, alto: 0.2, valorDeclarado: 80000 };

  it.each([
    [4, 0.4, 0.3, 0.2, 80000, 0.024, 45000, 450, 45450, 8635.5, 54085.5],
    [8, 0.5, 0.5, 0.4, 600000, 0.1, 51000, 1275, 52275, 9932.25, 62207.25],
    [15, 1, 1, 1, 1200000, 1, 65000, 2600, 67600, 12844, 80444],
  ])(
    'liquida el ejemplo de %i kg del enunciado',
    (
      peso,
      largo,
      ancho,
      alto,
      valorDeclarado,
      volumen,
      valorBruto,
      valorRecargo,
      subtotal,
      valorIva,
      totalPagar,
    ) => {
      const datos = { peso, largo, ancho, alto, valorDeclarado };
      expect(calcularVolumen(datos)).toBe(volumen);
      expect(calcularLiquidacion(datos, tarifas)).toMatchObject({
        valorBruto,
        valorRecargo,
        subtotal,
        valorIva,
        totalPagar,
      });
    },
  );

  it.each([
    [0.01, 45000],
    [5, 45000],
    [5.49, 45000],
    [5.5, 47000],
    [6.5, 49000],
  ])('cobra el exceso de %s kg redondeando desde medio kilo', (peso, esperado) => {
    expect(calcularLiquidacion({ ...paquete, peso }, tarifas)?.valorBruto).toBe(esperado);
  });

  it.each([
    [100000, 0.01],
    [100001, 0.015],
    [500000, 0.015],
    [500001, 0.025],
    [750000, 0.025],
    [750001, 0.03],
    [1000000, 0.03],
    [1000001, 0.04],
    [1500000, 0.04],
  ])('respeta el rango correspondiente a $%i declarados', (valorDeclarado, tasa) => {
    expect(calcularLiquidacion({ ...paquete, valorDeclarado }, tarifas)?.porcentajeRecargo).toBe(tasa);
  });

  it.each([
    [0, 1],
    [-1, 80000],
    [1, 0],
    [1, 1500001],
  ])('no cotiza con peso %s y valor declarado %s', (peso, valorDeclarado) => {
    expect(calcularLiquidacion({ ...paquete, peso, valorDeclarado }, tarifas)).toBeNull();
  });

  it('redondea el recargo antes de calcular el impuesto, sin perder medios centavos', () => {
    const resultado = calcularLiquidacion(paquete, { ...tarifas, tarifaBase: 100.5, tasaIva: 0.5 });
    expect(resultado).toMatchObject({ valorRecargo: 1.01, valorIva: 50.76, totalPagar: 152.27 });
  });
});
