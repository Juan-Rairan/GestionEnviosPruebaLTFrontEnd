import { TestBed } from '@angular/core/testing';
import { ActivatedRoute } from '@angular/router';
import { CargadorRemotos } from '@app/services/cargador-remotos.service';
import { ContenedorRemoto } from './contenedor-remoto.component';

describe('ContenedorRemoto', () => {
  const cargar = vi.fn<CargadorRemotos['cargar']>();
  beforeAll(() => {
    for (const etiqueta of ['env-admision', 'env-documento']) {
      if (!customElements.get(etiqueta)) customElements.define(etiqueta, class extends HTMLElement {});
    }
  });
  beforeEach(() => {
    cargar.mockReset().mockResolvedValue(undefined);
    TestBed.configureTestingModule({
      imports: [ContenedorRemoto],
      providers: [
        { provide: CargadorRemotos, useValue: { cargar } },
        { provide: ActivatedRoute, useValue: { snapshot: { data: { remoto: 'admision' } } } },
      ],
    });
  });

  it('carga la sección de la ruta y evita duplicar el elemento al volver a montarla', async () => {
    const fixture = TestBed.createComponent(ContenedorRemoto);
    fixture.detectChanges();
    await fixture.whenStable();
    await fixture.componentInstance.montar();
    expect(cargar).toHaveBeenCalledWith('admision');
    expect(fixture.nativeElement.querySelectorAll('env-admision')).toHaveLength(1);
  });

  it('monta el visor de Admisión con la solicitud recibida desde Reportes', async () => {
    const fixture = TestBed.createComponent(ContenedorRemoto);
    const solicitud = { numeroRemesa: 1000001, tipo: 'factura' };
    fixture.componentRef.setInput('documento', solicitud);
    fixture.detectChanges();
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelector('env-documento').solicitud).toEqual(solicitud);
    expect(fixture.nativeElement.querySelector('env-admision')).toBeNull();
  });

  it('ofrece reintentar cuando falla la carga y recupera el contenido', async () => {
    cargar.mockRejectedValueOnce(new Error('Sin conexión'));
    const fixture = TestBed.createComponent(ContenedorRemoto);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    fixture.nativeElement.querySelector('button').click();
    await fixture.whenStable();
    expect(fixture.componentInstance.estado()).toBe('listo');
    expect(fixture.nativeElement.querySelector('env-admision')).not.toBeNull();
  });
});
