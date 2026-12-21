import { Component, ElementRef, inject, signal } from '@angular/core';
import { FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import {
  LucideArrowRight,
  LucideEye,
  LucideEyeOff,
  LucideLockKeyhole,
  LucideUserRound,
  LucideMapPin,
} from '@lucide/angular';
import { ClientePortal } from '@app/utils/interfaces/portal.interface';

@Component({
  selector: 'env-iniciar-sesion',
  imports: [
    ReactiveFormsModule,
    LucideArrowRight,
    LucideEye,
    LucideEyeOff,
    LucideLockKeyhole,
    LucideUserRound,
    LucideMapPin,
  ],
  templateUrl: './iniciar-sesion.page.html',
})
export class IniciarSesion {
  readonly paisaje = new URL('cordillera.svg', import.meta.url).href;
  private readonly cliente = inject(ClientePortal);
  private readonly origen = inject<ElementRef<HTMLElement>>(ElementRef);
  private readonly usuarioGuardado = localStorage.getItem('senda:usuario') ?? '';
  readonly visible = signal(false);
  readonly enviando = signal(false);
  readonly error = signal('');
  readonly formulario = new FormGroup({
    usuario: new FormControl(this.usuarioGuardado, {
      nonNullable: true,
      validators: [Validators.required, Validators.pattern(/\S/)],
    }),
    clave: new FormControl('', { nonNullable: true, validators: Validators.required }),
    recordar: new FormControl(!!this.usuarioGuardado, { nonNullable: true }),
  });

  async ingresar(): Promise<void> {
    this.formulario.markAllAsTouched();
    if (this.formulario.invalid || this.enviando()) return;
    const { usuario, clave, recordar } = this.formulario.getRawValue();
    this.error.set('');
    this.enviando.set(true);
    try {
      await this.cliente.iniciarSesion(usuario.trim(), clave);
      if (recordar) localStorage.setItem('senda:usuario', usuario.trim());
      else localStorage.removeItem('senda:usuario');
      this.origen.nativeElement.dispatchEvent(
        new CustomEvent('ENV_SESION_INICIADA', { bubbles: true, composed: true }),
      );
    } catch (error) {
      this.error.set(error instanceof Error ? error.message : 'No fue posible iniciar sesión.');
    } finally {
      this.enviando.set(false);
    }
  }
}
