import { DestroyRef, Directive, ElementRef, inject, input } from '@angular/core';

const formatos = {
  letras: /[^\p{L} ]/gu,
  entero: /[^0-9]/g,
  decimal: /[^0-9.]/g,
  documento: /[^A-Za-z0-9]/g,
  direccion: /[^\p{L}0-9 #.,-]/gu,
  empresa: /[^\p{L}0-9 &.,'()/-]/gu,
};

@Directive({ selector: 'input[formato]' })
export class Formato {
  readonly formato = input.required<keyof typeof formatos>();

  constructor() {
    const campo = inject<ElementRef<HTMLInputElement>>(ElementRef).nativeElement;
    const limpiar = (evento: Event) => this.limpiar(evento);
    campo.addEventListener('input', limpiar, true);
    inject(DestroyRef).onDestroy(() => campo.removeEventListener('input', limpiar, true));
  }

  limpiar(evento: Event): void {
    const campo = evento.target as HTMLInputElement;
    const tipo = this.formato();
    let valor = campo.value.normalize('NFC');
    if (tipo === 'decimal') valor = valor.replace(',', '.');
    valor = valor.replace(formatos[tipo], '');
    if (tipo === 'decimal') {
      const [entero, ...fracciones] = valor.split('.');
      valor = entero.slice(0, 8) + (fracciones.length ? '.' + fracciones.join('').slice(0, 2) : '');
    }
    if (campo.value !== valor) campo.value = valor;
  }
}
