import { Component, computed, forwardRef, input, signal } from '@angular/core';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';
import { LucideCheck, LucideSearch } from '@lucide/angular';
import { ElementoCatalogo } from '../../formatos';

function normalizar(texto: string): string {
  return texto.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

@Component({
  selector: 'env-buscador-catalogo',
  imports: [LucideSearch, LucideCheck],
  providers: [{ provide: NG_VALUE_ACCESSOR, useExisting: forwardRef(() => BuscadorCatalogo), multi: true }],
  host: { class: 'relative block min-w-0' },
  templateUrl: './buscador-catalogo.component.html',
})
export class BuscadorCatalogo implements ControlValueAccessor {
  readonly opciones = input.required<ElementoCatalogo[]>();
  readonly etiqueta = input.required<string>();
  readonly opcional = input(false);
  readonly invalido = input(false);
  readonly lista = computed(() => 'lista-' + normalizar(this.etiqueta()).replaceAll(' ', '-'));
  readonly codigo = signal('');
  readonly busqueda = signal('');
  readonly abierto = signal(false);
  readonly haciaArriba = signal(false);
  readonly deshabilitado = signal(false);
  readonly indice = signal(-1);
  readonly seleccion = computed(() => this.opciones().find((opcion) => opcion.codigo === this.codigo()));
  readonly resultados = computed(() => {
    const texto = normalizar(this.busqueda());
    if (!texto)
      return this.opcional()
        ? [{ codigo: '', nombre: 'Todas las ciudades' }, ...this.opciones()]
        : this.opciones();
    return this.opciones().filter(
      (opcion) => normalizar(opcion.nombre).includes(texto) || opcion.codigo.includes(texto),
    );
  });

  private cambiar: (codigo: string) => void = () => {};
  private marcarTocado: () => void = () => {};

  writeValue(codigo: string | null): void {
    this.codigo.set(codigo ?? '');
    this.cerrar();
  }

  registerOnChange(cambiar: (codigo: string) => void): void {
    this.cambiar = cambiar;
  }
  registerOnTouched(marcar: () => void): void {
    this.marcarTocado = marcar;
  }
  setDisabledState(valor: boolean): void {
    this.deshabilitado.set(valor);
  }

  abrir(campo: HTMLInputElement): void {
    if (this.abierto()) return;
    const posicion = campo.getBoundingClientRect();
    this.haciaArriba.set(window.innerHeight - posicion.bottom < 235 && posicion.top > 235);
    this.abierto.set(true);
    campo.select();
  }

  filtrar(campo: HTMLInputElement): void {
    this.abrir(campo);
    this.busqueda.set(campo.value);
    this.indice.set(this.resultados().length ? 0 : -1);
    if (this.codigo()) {
      this.codigo.set('');
      this.cambiar('');
    }
  }

  elegir(opcion: ElementoCatalogo): void {
    this.codigo.set(opcion.codigo);
    this.cambiar(opcion.codigo);
    this.cerrar();
    this.marcarTocado();
  }

  finalizar(): void {
    const texto = normalizar(this.busqueda());
    const coincidencia =
      texto &&
      this.resultados().find((opcion) => normalizar(opcion.nombre) === texto || opcion.codigo === texto);
    if (coincidencia) this.elegir(coincidencia);
    else {
      this.cerrar();
      this.marcarTocado();
    }
  }

  private cerrar(): void {
    this.abierto.set(false);
    this.busqueda.set('');
    this.indice.set(-1);
  }

  manejarTecla(evento: KeyboardEvent, campo: HTMLInputElement): void {
    if (evento.key === 'Escape') return this.cerrar();
    if (evento.key === 'Enter' && this.abierto()) {
      evento.preventDefault();
      const opcion = this.resultados()[this.indice()];
      if (opcion) this.elegir(opcion);
      return;
    }
    if (evento.key !== 'ArrowDown' && evento.key !== 'ArrowUp') return;
    evento.preventDefault();
    this.abrir(campo);
    const cantidad = this.resultados().length;
    if (!cantidad) return;
    const siguiente = evento.key === 'ArrowDown' ? this.indice() + 1 : this.indice() - 1;
    this.indice.set(siguiente < 0 ? cantidad - 1 : siguiente % cantidad);
    requestAnimationFrame(() =>
      document.getElementById(`${this.lista()}-${this.indice()}`)?.scrollIntoView({ block: 'nearest' }),
    );
  }
}
