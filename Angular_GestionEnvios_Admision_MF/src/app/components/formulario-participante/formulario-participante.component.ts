import { Component, CUSTOM_ELEMENTS_SCHEMA, input } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule } from '@angular/forms';
import { LucideMapPin, LucideMapPinHouse, LucideChevronDown } from '@lucide/angular';
import type { ElementoCatalogo } from '@app/utils/formatos';
import { digitoVerificacion } from '../../utils/digito-verificacion.util';
import type { Participante } from '../../utils/interfaces/participante.interface';
import { Formato } from '../../directivas/formato.directive';

function texto(inicial = ''): FormControl<string> {
  return new FormControl(inicial, { nonNullable: true });
}

export function crearParticipante() {
  return new FormGroup(
    {
      tipoDocumento: texto('CC'),
      numeroDocumento: texto(),
      digitoVerificacion: texto(),
      primerNombre: texto(),
      segundoNombre: texto(),
      primerApellido: texto(),
      segundoApellido: texto(),
      razonSocial: texto(),
      codigoCiudad: texto(),
      direccion: texto(),
      telefono: texto(),
    },
    {
      validators: (grupo) => {
        const datos = grupo.value;
        const errores: Record<string, string> = {};
        const formatos: Record<string, RegExp> = {
          CC: /^\d{3,10}$/,
          NIT: /^\d{9}$/,
          CE: /^[A-Za-z0-9]{3,15}$/,
          PASAPORTE: /^[A-Za-z0-9]{3,20}$/,
        };
        if (!formatos[datos.tipoDocumento]?.test(datos.numeroDocumento))
          errores['numeroDocumento'] = 'Revisa el número de documento.';
        if (datos.tipoDocumento === 'NIT') {
          if (
            !datos.digitoVerificacion ||
            Number(datos.digitoVerificacion) !== digitoVerificacion(datos.numeroDocumento)
          )
            errores['digitoVerificacion'] = 'Verifica el DV.';
          if (!datos.razonSocial.trim()) errores['razonSocial'] = 'Ingresa la razón social.';
        } else {
          if (!datos.primerNombre.trim()) errores['primerNombre'] = 'Ingresa el primer nombre.';
          if (!datos.primerApellido.trim()) errores['primerApellido'] = 'Ingresa el primer apellido.';
        }
        if (!datos.codigoCiudad) errores['codigoCiudad'] = 'Elige la ciudad.';
        if (!datos.direccion.trim()) errores['direccion'] = 'Ingresa la dirección.';
        if (!/^\d{10}$/.test(datos.telefono)) errores['telefono'] = 'El teléfono debe tener 10 dígitos.';
        return Object.keys(errores).length ? errores : null;
      },
    },
  );
}

type FormularioPersona = ReturnType<typeof crearParticipante>;

export function obtenerParticipante(formulario: FormularioPersona): Participante {
  const datos = formulario.getRawValue();
  const empresa = datos.tipoDocumento === 'NIT';
  return {
    ...datos,
    digitoVerificacion: empresa ? Number(datos.digitoVerificacion) : null,
    razonSocial: empresa ? datos.razonSocial.trim() : '',
    primerNombre: empresa ? '' : datos.primerNombre.trim(),
    segundoNombre: empresa ? '' : datos.segundoNombre.trim(),
    primerApellido: empresa ? '' : datos.primerApellido.trim(),
    segundoApellido: empresa ? '' : datos.segundoApellido.trim(),
  };
}

@Component({
  selector: 'env-participante',
  imports: [ReactiveFormsModule, Formato, LucideMapPin, LucideMapPinHouse, LucideChevronDown],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  templateUrl: './formulario-participante.component.html',
})
export class FormularioParticipante {
  readonly grupo = input.required<FormularioPersona>();
  readonly titulo = input.required<'Remitente' | 'Destinatario'>();
  readonly ciudades = input.required<ElementoCatalogo[]>();
  readonly documentos = input.required<ElementoCatalogo[]>();
  readonly nombres = [
    ['primerNombre', 'Primer nombre'],
    ['segundoNombre', 'Segundo nombre'],
    ['primerApellido', 'Primer apellido'],
    ['segundoApellido', 'Segundo apellido'],
  ] as const;

  cambioDocumento(): void {
    this.grupo().controls.numeroDocumento.reset();
    this.grupo().controls.digitoVerificacion.reset();
  }

  cambiarCiudad(evento: Event): void {
    const ciudad = this.grupo().controls.codigoCiudad;
    ciudad.setValue((evento as CustomEvent<string>).detail);
    ciudad.markAsDirty();
  }

  error(campo: keyof FormularioPersona['controls']): string {
    return this.grupo().controls[campo].touched ? (this.grupo().errors?.[campo] ?? '') : '';
  }
}
