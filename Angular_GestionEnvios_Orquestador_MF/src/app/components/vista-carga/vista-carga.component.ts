import { NgTemplateOutlet } from '@angular/common';
import { Component, input } from '@angular/core';
import type { Remoto } from '../../services/cargador-remotos.service';

type Vista = Remoto | 'formulario' | 'ventas' | 'documento';

@Component({
  selector: 'env-vista-carga',
  imports: [NgTemplateOutlet],
  templateUrl: './vista-carga.component.html',
  styleUrl: './vista-carga.component.css',
  host: { class: 'block print:hidden', role: 'status' },
})
export class VistaCarga {
  readonly vista = input.required<Vista>();
  readonly mensajes: Record<Vista, string> = {
    autenticacion: 'Preparando el inicio de sesión',
    admision: 'Abriendo el registro de envíos',
    formulario: 'Consultando ciudades y tarifas',
    reportes: 'Abriendo el reporte de ventas',
    ventas: 'Consultando ventas',
    documento: 'Preparando la vista previa del documento',
  };
}
