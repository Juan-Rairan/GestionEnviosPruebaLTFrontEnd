import { Component, computed, input, output, signal } from '@angular/core';
import { LucideCheck, LucideSearch } from '@lucide/angular';

interface ElementoCatalogo {
  codigo: string;
  nombre: string;
}

function normalizar(texto: string): string {
  return texto.trim().normalize('NFD').replace(/\p{M}/gu, '').toLowerCase();
}

@Component({
  selector: 'env-selector',
  imports: [LucideSearch, LucideCheck],
  host: { class: 'relative block min-w-0' },
  templateUrl: './buscador-catalogo.component.html',
})
export class BuscadorCatalogo {
  readonly opciones = input<ElementoCatalogo[]>([]);
  readonly etiqueta = input('');
  readonly opcional = input(false);
  readonly invalido = input(false);
  readonly lista = computed(() => 'lista-' + normalizar(this.etiqueta()).replaceAll(' ', '-'));
  readonly codigo = input('');
  readonly cambio = output<string>();
  readonly tocado = output<void>();
  readonly busqueda = signal('');
  readonly abierto = signal(false);
  readonly haciaArriba = signal(false);
  readonly deshabilitado = input(false);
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
      this.cambio.emit('');
    }
  }

  elegir(opcion: ElementoCatalogo): void {
    this.cambio.emit(opcion.codigo);
    this.cerrar();
    this.tocado.emit();
  }

  finalizar(): void {
    const texto = normalizar(this.busqueda());
    const coincidencia =
      texto &&
      this.resultados().find((opcion) => normalizar(opcion.nombre) === texto || opcion.codigo === texto);
    if (coincidencia) this.elegir(coincidencia);
    else {
      this.cerrar();
      this.tocado.emit();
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
