import { Component, ElementRef, inject, input, signal, viewChild, DestroyRef } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import type { SolicitudDocumento } from '@app/utils/interfaces/portal.interface';
import { CargadorRemotos, type Remoto } from '../../services/cargador-remotos.service';
import { VistaCarga } from '../vista-carga/vista-carga.component';

@Component({
  selector: 'env-contenedor',
  imports: [VistaCarga],
  template: `
    @if (estado() === 'cargando') {
      <env-vista-carga [vista]="documento() ? 'documento' : remoto" />
    } @else if (estado() === 'error') {
      <div class="grid min-h-72 place-content-center gap-4 text-center text-pino" role="alert">
        <p>No fue posible abrir esta sección.</p>
        <button class="accion" (click)="montar()">Volver a intentar</button>
      </div>
    }
    <div #espacio></div>
  `,
})
export class ContenedorRemoto {
  readonly remoto: Remoto = inject(ActivatedRoute).snapshot.data['remoto'];
  private readonly cargador = inject(CargadorRemotos);
  private readonly ciclo = inject(DestroyRef);
  private readonly espacio = viewChild.required<ElementRef<HTMLElement>>('espacio');
  readonly documento = input<SolicitudDocumento>();
  readonly estado = signal<'cargando' | 'listo' | 'error'>('cargando');

  ngAfterViewInit(): void {
    void this.montar();
  }

  async montar(): Promise<void> {
    this.estado.set('cargando');
    const documento = this.documento();
    const nombre = documento ? 'admision' : this.remoto;
    try {
      await this.cargador.cargar(nombre);
      if (this.ciclo.destroyed) return;
      const etiqueta = documento ? 'env-documento' : `env-${nombre}`;
      if (!customElements.get(etiqueta)) throw new Error('Elemento sin registrar');
      const elemento = document.createElement(etiqueta);
      if (documento) Object.assign(elemento, { solicitud: documento });
      this.espacio().nativeElement.replaceChildren(elemento);
      this.estado.set('listo');
    } catch {
      this.estado.set('error');
    }
  }
}
