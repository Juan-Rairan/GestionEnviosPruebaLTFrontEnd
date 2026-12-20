export interface Participante {
  tipoDocumento: string;
  numeroDocumento: string;
  digitoVerificacion: number | null;
  primerNombre: string;
  segundoNombre: string;
  primerApellido: string;
  segundoApellido: string;
  razonSocial: string;
  codigoCiudad: string;
  direccion: string;
  telefono: string;
}
