import { Component, CUSTOM_ELEMENTS_SCHEMA, ElementRef, effect, inject } from '@angular/core';
import { toSignal } from '@angular/core/rxjs-interop';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  LucideCircleCheck,
  LucidePackage,
  LucideArrowRight,
  LucideReceiptText,
  LucideWeight,
  LucideBox,
} from '@lucide/angular';
import type { SolicitudDocumento, TipoDocumento } from '@app/utils/interfaces/portal.interface';
import { pesos, porcentaje } from '@app/utils/formatos';
import { AdmisionEstado } from '../../state/admision.state';
import {
  crearParticipante,
  FormularioParticipante,
  obtenerParticipante,
} from '../../components/formulario-participante/formulario-participante.component';
import { Formato } from '../../directivas/formato.directive';

function medida(): FormControl<string> {
  return new FormControl('', {
    nonNullable: true,
    validators: [Validators.required, Validators.min(0.01), Validators.pattern(/^\d{1,8}(\.\d{1,2})?$/)],
  });
}

@Component({
  selector: 'env-registro',
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
  providers: [AdmisionEstado],
  imports: [
    FormularioParticipante,
    Formato,
    ReactiveFormsModule,
    LucidePackage,
    LucideCircleCheck,
    LucideArrowRight,
    LucideReceiptText,
    LucideWeight,
    LucideBox,
  ],
  templateUrl: './registrar-envio.page.html',
})
export class RegistrarEnvio {
  readonly estado = inject(AdmisionEstado);
  private readonly origen = inject<ElementRef<HTMLElement>>(ElementRef);
  readonly pesos = pesos;
  readonly porcentaje = porcentaje;
  readonly campos = [
    ['peso', 'Peso', 'kg'],
    ['largo', 'Largo', 'm'],
    ['ancho', 'Ancho', 'm'],
    ['alto', 'Alto', 'm'],
    ['valorDeclarado', 'Valor declarado', 'COP'],
  ] as const;
  readonly remitente = crearParticipante();
  readonly destinatario = crearParticipante();
  readonly medidas = new FormGroup({
    peso: medida(),
    largo: medida(),
    ancho: medida(),
    alto: medida(),
    valorDeclarado: medida(),
  });
  private readonly valores = toSignal(this.medidas.valueChanges, {
    initialValue: this.medidas.getRawValue(),
  });

  constructor() {
    void this.estado.cargarDatos();
    effect(() => {
      const datos = this.valores();
      this.estado.paquete.set({
        peso: Number(datos.peso),
        largo: Number(datos.largo),
        ancho: Number(datos.ancho),
        alto: Number(datos.alto),
        valorDeclarado: Number(datos.valorDeclarado),
      });
    });
  }

  async confirmar(): Promise<void> {
    const grupos = [this.remitente, this.destinatario, this.medidas];
    grupos.forEach((grupo) => grupo.markAllAsTouched());
    if (grupos.some((grupo) => grupo.invalid)) {
      this.estado.error.set('Revisa los campos señalados antes de confirmar.');
      requestAnimationFrame(() => {
        this.origen.nativeElement.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus();
      });
      return;
    }
    await this.estado.confirmar(obtenerParticipante(this.remitente), obtenerParticipante(this.destinatario));
    if (this.estado.venta()) window.scrollTo({ top: 0 });
  }

  imprimir(numeroRemesa: number, tipo: TipoDocumento): void {
    this.origen.nativeElement.dispatchEvent(
      new CustomEvent<SolicitudDocumento>('ENV_ABRIR_DOCUMENTO', {
        detail: { numeroRemesa, tipo },
        bubbles: true,
        composed: true,
      }),
    );
  }

  nuevoEnvio(): void {
    this.remitente.reset();
    this.destinatario.reset();
    this.medidas.reset();
    this.estado.venta.set(null);
    void this.estado.cargarDatos();
  }
}
