import { Component, ElementRef, effect, inject, signal, viewChild } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { LucideChartColumn, LucideLogOut, LucidePackagePlus, LucideTimerOff, LucideX } from '@lucide/angular';
import type { SolicitudDocumento } from '@app/utils/interfaces/portal.interface';
import { Sesion } from '@app/seguridad/sesion';
import { ContenedorRemoto } from '../../components/contenedor-remoto/contenedor-remoto.component';
import { VistaCarga } from '../../components/vista-carga/vista-carga.component';
import { CargadorRemotos, type Remoto } from '../../services/cargador-remotos.service';

@Component({
  selector: 'env-portal',
  imports: [
    RouterOutlet,
    RouterLink,
    RouterLinkActive,
    ContenedorRemoto,
    VistaCarga,
    LucideChartColumn,
    LucidePackagePlus,
    LucideLogOut,
    LucideTimerOff,
    LucideX,
  ],
  templateUrl: './portal.component.html',
  host: {
    '(ENV_SESION_INICIADA)': 'abrirAdmision()',
    '(ENV_ABRIR_DOCUMENTO)': 'abrirDocumento($event)',
    '(ENV_CERRAR_DOCUMENTO)': 'documento.set(null)',
    '(document:keydown.escape)': 'documento.set(null)',
  },
})
export class Portal {
  readonly sesion = inject(Sesion);
  private readonly rutas = inject(Router);
  private readonly cargador = inject(CargadorRemotos);
  readonly vistaInicial = signal<Remoto | null>(null);
  readonly documento = signal<SolicitudDocumento | null>(null);
  readonly aviso = signal('');
  private readonly avisoVencimiento = viewChild.required<ElementRef<HTMLDialogElement>>('avisoVencimiento');

  constructor() {
    effect(() => {
      if (!this.sesion.vencida()) return;
      this.documento.set(null);
      this.aviso.set('');
      this.avisoVencimiento().nativeElement.showModal();
      void this.rutas.navigateByUrl('/ingreso', { replaceUrl: true });
    });
  }

  async ngOnInit(): Promise<void> {
    if (sessionStorage.getItem('senda:sesion')) {
      const vista = location.pathname === '/reportes' ? 'reportes' : 'admision';
      this.vistaInicial.set(vista);
      // Solo se descarga el módulo. Los guards y las consultas esperan a que se restaure la sesión.
      void this.cargador.cargar(vista).catch(() => undefined);
      await this.sesion.restaurarSesion();
      this.vistaInicial.set(null);
    }
    this.rutas.initialNavigation();
  }

  abrirAdmision(): void {
    void this.rutas.navigateByUrl('/admision');
  }

  abrirDocumento(evento: Event): void {
    const datos: SolicitudDocumento = (evento as CustomEvent<SolicitudDocumento>).detail;
    if (
      this.sesion.usuario() &&
      Number.isSafeInteger(datos?.numeroRemesa) &&
      ['remesa', 'factura'].includes(datos.tipo)
    ) {
      this.documento.set(datos);
    }
  }

  async salir(): Promise<void> {
    try {
      await this.sesion.cerrarSesion();
      this.documento.set(null);
      this.aviso.set('');
      await this.rutas.navigateByUrl('/ingreso');
    } catch {
      this.aviso.set('No se pudo cerrar la sesión. Intenta de nuevo.');
    }
  }
}
