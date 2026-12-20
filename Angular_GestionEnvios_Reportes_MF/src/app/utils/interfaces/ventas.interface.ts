export interface ResumenVenta {
  numeroRemesa: number;
  fechaRegistro: string;
  ciudadOrigen: string;
  direccionOrigen: string;
  ciudadDestino: string;
  direccionDestino: string;
  peso: number;
  valorDeclarado: number;
  totalPagar: number;
}

export interface PaginaVentas {
  pagina: number;
  tamanoPagina: number;
  totalRegistros: number;
  ventas: ResumenVenta[];
}
