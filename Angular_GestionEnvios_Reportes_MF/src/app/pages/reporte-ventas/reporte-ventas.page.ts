import { Component, ElementRef, inject, signal } from '@angular/core';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { LucideFileText, LucidePackageSearch, LucideReceiptText, LucideSearch } from '@lucide/angular';
import { emitirEvento, obtenerMensaje, TipoDocumento } from '@compartido/comunicacion/contratos';
import { ElementoCatalogo, fechaColombia, pesos } from '@compartido/formatos';
import { BuscadorCatalogo } from '@compartido/components/buscador-catalogo/buscador-catalogo.component';
import { VentasApi } from '../../api/ventas.api';
import type { PaginaVentas } from '../../utils/interfaces/ventas.interface';

@Component({
  selector: 'env-reporte-ventas',
  imports: [
    ReactiveFormsModule,
    BuscadorCatalogo,
    LucideFileText,
    LucidePackageSearch,
    LucideReceiptText,
    LucideSearch,
  ],
  templateUrl: './reporte-ventas.page.html',
})
export class ReporteVentas {
  private readonly api = inject(VentasApi);
  private readonly origen = inject<ElementRef<HTMLElement>>(ElementRef);
  private filtrosAplicados: Record<string, string> = {};
  readonly filtros = inject(FormBuilder).nonNullable.group({
    numeroRemesa: '',
    desde: '',
    hasta: '',
    origen: '',
    destino: '',
  });
  readonly ciudades = signal<ElementoCatalogo[]>([]);
  readonly pagina = signal<PaginaVentas | null>(null);
  readonly error = signal('');
  readonly cargando = signal(false);
  readonly pesos = pesos;
  readonly fecha = (valor: string) => fechaColombia.format(new Date(valor));

  ngOnInit(): void {
    void this.api
      .obtenerCiudades()
      .then((ciudades) => this.ciudades.set(ciudades))
      .catch((error) => this.error.set(obtenerMensaje(error)));
    void this.consultar();
  }

  async consultar(numeroPagina?: number): Promise<void> {
    if (this.cargando()) return;
    this.cargando.set(true);
    this.error.set('');
    if (!numeroPagina) this.filtrosAplicados = this.filtros.getRawValue();
    try {
      this.pagina.set(await this.api.obtenerVentas(numeroPagina ?? 1, this.filtrosAplicados));
    } catch (error) {
      this.pagina.set(null);
      this.error.set(obtenerMensaje(error));
    } finally {
      this.cargando.set(false);
    }
  }

  abrir(numeroRemesa: number, tipo: TipoDocumento): void {
    emitirEvento(this.origen.nativeElement, 'ENV_ABRIR_DOCUMENTO', { numeroRemesa, tipo });
  }
}
