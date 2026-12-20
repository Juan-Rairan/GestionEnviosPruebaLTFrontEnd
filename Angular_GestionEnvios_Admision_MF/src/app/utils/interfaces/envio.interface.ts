import type { Liquidacion, Paquete, Tarifas } from './liquidacion.interface';
import type { Participante } from './participante.interface';

export interface Configuracion {
  parametros: Tarifas;
  version: number;
}

export interface Venta {
  numeroRemesa: number;
  numeroFactura: number;
  liquidacion: Liquidacion;
}

export interface Registro {
  remitente: Participante;
  destinatario: Participante;
  paquete: Paquete;
  versionTarifas: number;
}

type Persona = Participante & { ciudad: string };

interface DocumentoBase {
  numeroRemesa: number;
  fechaRegistro: string;
}

export interface Remesa extends DocumentoBase, Paquete {
  remitente: Persona;
  destinatario: Persona;
  volumen: number;
}

export interface Factura extends DocumentoBase, Liquidacion {
  titular: Persona;
  numeroFactura: number;
}
