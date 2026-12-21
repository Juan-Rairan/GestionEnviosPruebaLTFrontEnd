import { Component } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Formato } from './formato.directive';

@Component({ imports: [Formato], template: `<input [formato]="tipo" />` })
class CampoDePrueba {
  tipo: ReturnType<Formato['formato']> = 'letras';
}

describe('Formato', () => {
  const ejemplos: [CampoDePrueba['tipo'], string, string][] = [
    ['letras', 'María Ñúñez!23', 'María Ñúñez'],
    ['entero', '30A-5.4', '3054'],
    ['decimal', '0,459', '0.45'],
    ['decimal', '123456789.2.3', '12345678.23'],
    ['documento', 'P.01 23', 'P0123'],
    ['direccion', 'Carrera 8 # 4-2<>', 'Carrera 8 # 4-2'],
    ['empresa', 'Envíos & Cía. S.A.S.<>', 'Envíos & Cía. S.A.S.'],
  ];

  it.each(ejemplos)('filtra %s antes de entregar la entrada %s al formulario', (tipo, texto, esperado) => {
    const fixture = TestBed.createComponent(CampoDePrueba);
    fixture.componentInstance.tipo = tipo;
    fixture.detectChanges();
    const campo: HTMLInputElement = fixture.nativeElement.querySelector('input');
    const recibir = vi.fn();
    campo.addEventListener('input', () => recibir(campo.value));
    campo.value = texto;
    campo.dispatchEvent(new Event('input', { bubbles: true }));
    expect(recibir).toHaveBeenCalledWith(esperado);
  });
});
