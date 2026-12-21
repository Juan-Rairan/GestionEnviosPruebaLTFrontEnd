import { Component, CUSTOM_ELEMENTS_SCHEMA, inject, input, signal } from '@angular/core';
import { LucidePrinter } from '@lucide/angular';
import type { SolicitudDocumento } from '@app/utils/interfaces/portal.interface';
import { fechaColombia, pesos, porcentaje, obtenerMensaje } from '@app/utils/formatos';
import { EnviosApi } from '../../api/envios.api';
import type { Factura, Remesa } from '../../utils/interfaces/envio.interface';

@Component({
  selector: 'env-vista-documento',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  imports: [LucidePrinter],
  templateUrl: './documento-envio.component.html',
})
export class DocumentoEnvio {
  private readonly api = inject(EnviosApi);
  readonly solicitud = input.required<SolicitudDocumento>();
  readonly datos = signal<Remesa | Factura | null>(null);
  readonly error = signal('');
  readonly fecha = (valor: string) => fechaColombia.format(new Date(valor));
  readonly pesos = pesos;
  readonly porcentaje = porcentaje;

  async ngOnInit(): Promise<void> {
    try {
      this.datos.set(await this.api.obtenerDocumento(this.solicitud()));
    } catch (error) {
      this.error.set(obtenerMensaje(error));
    }
  }

  imprimir(): void {
    window.print();
  }
}
