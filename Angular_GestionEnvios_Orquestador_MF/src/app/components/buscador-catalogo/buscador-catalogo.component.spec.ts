import { ComponentFixture, TestBed } from '@angular/core/testing';
import { BuscadorCatalogo } from './buscador-catalogo.component';

describe('BuscadorCatalogo', () => {
  let fixture: ComponentFixture<BuscadorCatalogo>;
  let campo: HTMLInputElement;
  const cambio = vi.fn();
  const tocado = vi.fn();

  beforeEach(() => {
    cambio.mockClear();
    tocado.mockClear();
    fixture = TestBed.createComponent(BuscadorCatalogo);
    fixture.componentRef.setInput('opciones', [
      { codigo: '05001', nombre: 'Medellín' },
      { codigo: '11001', nombre: 'Bogotá D.C.' },
    ]);
    fixture.componentRef.setInput('etiqueta', 'Ciudad de origen');
    fixture.componentInstance.cambio.subscribe(cambio);
    fixture.componentInstance.tocado.subscribe(tocado);
    fixture.detectChanges();
    campo = fixture.nativeElement.querySelector('input');
  });

  function buscar(texto: string): void {
    campo.value = texto;
    campo.dispatchEvent(new Event('input'));
    fixture.detectChanges();
  }

  function tecla(key: string): void {
    campo.dispatchEvent(new KeyboardEvent('keydown', { key }));
    fixture.detectChanges();
  }

  it.each(['medellin', 'MEDELLÍN', '05001'])(
    'selecciona el código DANE al buscar %s y pulsar Enter',
    (texto) => {
      buscar(texto);
      expect(fixture.nativeElement.querySelectorAll('[role="option"]')).toHaveLength(1);
      tecla('Enter');
      expect(cambio).toHaveBeenCalledWith('05001');
      expect(campo.getAttribute('aria-expanded')).toBe('false');
    },
  );

  it('navega en ambos sentidos y vuelve al inicio desde el último resultado', () => {
    tecla('ArrowUp');
    expect(campo.getAttribute('aria-activedescendant')).toBe('lista-ciudad-de-origen-1');
    tecla('ArrowDown');
    tecla('Enter');
    expect(cambio).toHaveBeenCalledWith('05001');
  });

  it('no conserva una selección anterior al buscar una ciudad inexistente', () => {
    fixture.componentRef.setInput('codigo', '11001');
    fixture.detectChanges();
    expect(campo.value).toBe('Bogotá D.C.');
    buscar('ciudad inexistente');
    expect(fixture.nativeElement.textContent).toContain('Sin coincidencias');
    tecla('ArrowDown');
    tecla('Enter');
    tecla('Escape');
    expect(cambio).toHaveBeenCalledExactlyOnceWith('');
    expect(fixture.componentInstance.abierto()).toBe(false);
  });

  it('acepta coincidencias completas al salir, pero nunca selecciona texto parcial automáticamente', () => {
    buscar('med');
    campo.dispatchEvent(new Event('blur'));
    expect(cambio).not.toHaveBeenCalled();
    expect(tocado).toHaveBeenCalledOnce();
    buscar('05001');
    campo.dispatchEvent(new Event('blur'));
    expect(cambio).toHaveBeenCalledWith('05001');
  });

  it('permite volver a todas las ciudades en los filtros opcionales', () => {
    fixture.componentRef.setInput('opcional', true);
    campo.click();
    fixture.detectChanges();
    const opcion: HTMLElement = fixture.nativeElement.querySelector('[role="option"]');
    expect(opcion.textContent).toContain('Todas las ciudades');
    opcion.click();
    expect(cambio).toHaveBeenCalledWith('');
  });
});
