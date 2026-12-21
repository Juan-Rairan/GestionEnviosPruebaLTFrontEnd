import { TestBed } from '@angular/core/testing';
import {
  crearParticipante,
  FormularioParticipante,
  obtenerParticipante,
} from './formulario-participante.component';

describe('FormularioParticipante', () => {
  const persona = {
    primerNombre: ' María José ',
    primerApellido: ' Muñoz ',
    telefono: '3000000000',
    direccion: 'Calle 4 # 7-20',
    codigoCiudad: '05001',
    numeroDocumento: '0012345',
  };

  it.each([
    ['CC', '0012345'],
    ['CE', 'AB1234'],
    ['PASAPORTE', 'P9090'],
  ])('admite %s sin segundo nombre ni segundo apellido', (tipoDocumento, numeroDocumento) => {
    const grupo = crearParticipante();
    grupo.patchValue({
      ...persona,
      tipoDocumento,
      numeroDocumento,
      razonSocial: 'Anterior',
      digitoVerificacion: '1',
    });
    expect(grupo.valid).toBe(true);
    expect(obtenerParticipante(grupo)).toMatchObject({
      primerNombre: 'María José',
      primerApellido: 'Muñoz',
      numeroDocumento,
      razonSocial: '',
      digitoVerificacion: null,
    });
  });

  it.each([
    ['CC', '123B'],
    ['CE', '12-3'],
    ['PASAPORTE', 'AB 1'],
    ['OTRO', '123456'],
  ])('rechaza el número %s con formato inválido', (tipoDocumento, numeroDocumento) => {
    const grupo = crearParticipante();
    grupo.patchValue({ ...persona, tipoDocumento, numeroDocumento });
    expect(grupo.hasError('numeroDocumento')).toBe(true);
  });

  it('exige la razón social y el dígito válido para NIT y descarta los nombres de persona natural', () => {
    const grupo = crearParticipante();
    grupo.patchValue({
      ...persona,
      tipoDocumento: 'NIT',
      numeroDocumento: '900123456',
      digitoVerificacion: '7',
    });
    expect(grupo.hasError('razonSocial')).toBe(true);
    expect(grupo.hasError('digitoVerificacion')).toBe(true);
    grupo.patchValue({ razonSocial: ' Logística 2026 S.A.S. ', digitoVerificacion: '8' });
    expect(grupo.valid).toBe(true);
    expect(obtenerParticipante(grupo)).toMatchObject({
      razonSocial: 'Logística 2026 S.A.S.',
      digitoVerificacion: 8,
      primerNombre: '',
      primerApellido: '',
    });
  });

  it.each(['123456789', '300 000000', '12345678901', '300000000A'])('rechaza el teléfono %s', (telefono) => {
    const grupo = crearParticipante();
    grupo.patchValue({ ...persona, telefono });
    expect(grupo.hasError('telefono')).toBe(true);
  });

  it('limpia la identificación al cambiar de tipo y escucha el código del buscador de ciudades', () => {
    TestBed.configureTestingModule({ imports: [FormularioParticipante] });
    const fixture = TestBed.createComponent(FormularioParticipante);
    const grupo = crearParticipante();
    grupo.patchValue({ ...persona, digitoVerificacion: '8' });
    fixture.componentRef.setInput('grupo', grupo);
    fixture.componentRef.setInput('titulo', 'Destinatario');
    fixture.componentRef.setInput('documentos', [{ codigo: 'CC' }, { codigo: 'NIT' }]);
    fixture.componentRef.setInput('ciudades', []);
    fixture.detectChanges();
    const tipo: HTMLSelectElement = fixture.nativeElement.querySelector('select');
    tipo.value = 'NIT';
    tipo.dispatchEvent(new Event('change'));
    fixture.detectChanges();
    expect(grupo.value).toMatchObject({ numeroDocumento: '', digitoVerificacion: '' });
    expect(fixture.nativeElement.textContent).toContain('Razón social');
    const buscador: HTMLElement = fixture.nativeElement.querySelector('env-buscador-catalogo');
    buscador.dispatchEvent(new CustomEvent('cambio', { detail: '11001' }));
    buscador.dispatchEvent(new CustomEvent('tocado'));
    expect(grupo.controls.codigoCiudad.value).toBe('11001');
    expect(grupo.controls.codigoCiudad.touched).toBe(true);
    expect(grupo.controls.codigoCiudad.dirty).toBe(true);
  });
});
