export interface Paquete {
  peso: number;
  largo: number;
  ancho: number;
  alto: number;
  valorDeclarado: number;
}

export interface Tarifas {
  tarifaBase: number;
  pesoBase: number;
  valorKilogramoAdicional: number;
  volumenMaximo: number;
  valorDeclaradoMaximo: number;
  tasaIva: number;
  rangos: { hasta: number; porcentaje: number }[];
}

export interface Liquidacion {
  valorBruto: number;
  porcentajeRecargo: number;
  valorRecargo: number;
  subtotal: number;
  porcentajeIva: number;
  valorIva: number;
  totalPagar: number;
}
