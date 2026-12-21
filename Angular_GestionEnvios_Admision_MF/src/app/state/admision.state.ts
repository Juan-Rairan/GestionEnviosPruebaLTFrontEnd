import { Injectable, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EMPTY, catchError, exhaustMap, filter, from, fromEvent, interval, map, merge } from 'rxjs';
import { ElementoCatalogo, obtenerMensaje } from '@app/utils/formatos';
import { calcularLiquidacion, calcularVolumen } from '../services/liquidacion.service';
import type { Paquete } from '../utils/interfaces/liquidacion.interface';
import type { Participante } from '../utils/interfaces/participante.interface';
import type { Configuracion, Venta } from '../utils/interfaces/envio.interface';
import { EnviosApi } from '../api/envios.api';

@Injectable()
export class AdmisionEstado {
  private readonly api = inject(EnviosApi);
  readonly ciudades = signal<ElementoCatalogo[]>([]);
  readonly documentos = signal<ElementoCatalogo[]>([]);
  readonly configuracion = signal<Configuracion | null>(null);
  readonly paquete = signal<Paquete>({ peso: 0, largo: 0, ancho: 0, alto: 0, valorDeclarado: 0 });
  readonly ocupado = signal(false);
  readonly error = signal('');
  readonly avisoTarifa = signal('');
  readonly venta = signal<Venta | null>(null);
  readonly volumen = computed(() => calcularVolumen(this.paquete()));
  readonly volumenFormateado = computed(() =>
    this.volumen().toLocaleString('es-CO', { maximumFractionDigits: 6 }),
  );
  readonly excesoVolumen = computed(() => {
    const tarifas = this.configuracion()?.parametros;
    if (!tarifas || this.volumen() <= tarifas.volumenMaximo) return '';
    const maximo = tarifas.volumenMaximo.toLocaleString('es-CO', { maximumFractionDigits: 6 });
    return `El paquete ocupa ${this.volumenFormateado()} m³ y supera el máximo de ${maximo} m³. Revisa las medidas en metros.`;
  });
  readonly liquidacion = computed(() => {
    const tarifas = this.configuracion()?.parametros;
    return tarifas ? calcularLiquidacion(this.paquete(), tarifas) : null;
  });
  readonly restriccion = computed(() => {
    const tarifas = this.configuracion()?.parametros;
    if (!tarifas) return '';
    if (this.excesoVolumen()) return this.excesoVolumen();
    if (this.paquete().valorDeclarado > tarifas.valorDeclaradoMaximo)
      return `El valor declarado máximo es $${tarifas.valorDeclaradoMaximo.toLocaleString('es-CO')}.`;
    return '';
  });

  constructor() {
    merge(interval(5000), fromEvent(window, 'focus'), fromEvent(document, 'visibilitychange'))
      .pipe(
        filter(() => !document.hidden && !this.ocupado() && !this.venta() && !!this.configuracion()),
        exhaustMap(() => {
          const anterior = this.configuracion();
          return from(this.api.obtenerTarifas()).pipe(
            map((actual) => ({ anterior, actual })),
            catchError(() => EMPTY), // Un fallo temporal no debe borrar la cotización ni detener las consultas.
          );
        }),
        takeUntilDestroyed(),
      )
      .subscribe(({ anterior, actual }) => {
        if (
          this.venta() ||
          this.ocupado() ||
          this.configuracion() !== anterior ||
          actual.version === anterior?.version
        )
          return;
        this.configuracion.set(actual);
        if (this.paquete().peso > 0 || this.paquete().valorDeclarado > 0) {
          this.avisoTarifa.set('Las tarifas cambiaron. Revisa el nuevo total antes de confirmar.');
        }
      });
  }

  async cargarDatos(): Promise<void> {
    this.error.set('');
    this.avisoTarifa.set('');
    try {
      const [ciudades, documentos, configuracion] = await this.api.obtenerCatalogos();
      this.ciudades.set(ciudades);
      this.documentos.set(documentos);
      this.configuracion.set(configuracion);
    } catch (error) {
      this.error.set(obtenerMensaje(error));
    }
  }

  async confirmar(remitente: Participante, destinatario: Participante): Promise<void> {
    const tarifas = this.configuracion();
    if (this.ocupado() || !tarifas || this.venta() || this.restriccion()) return;
    this.ocupado.set(true);
    this.error.set('');
    this.avisoTarifa.set('');
    try {
      this.venta.set(
        await this.api.registrarEnvio({
          remitente,
          destinatario,
          paquete: this.paquete(),
          versionTarifas: tarifas.version,
        }),
      );
    } catch (error) {
      if (error && typeof error === 'object' && 'estado' in error && error.estado === 409) {
        await this.cargarDatos();
      }
      if (!this.error()) this.error.set(obtenerMensaje(error));
    } finally {
      this.ocupado.set(false);
    }
  }
}
