import { ChangeDetectionStrategy } from "@angular/core";
import { Component, inject } from "@angular/core";
import { RouterLink } from "@angular/router";
import { CursosService } from "../core/servicios";
import { Reporte } from "../core/modelos";
import { mensaje } from "../core/seguridad";
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink],
  template: `<small>Administración</small>
    <h1>Resumen académico</h1>
    @if (r) {
      <div class="metricas">
        @for (k of claves; track k) {
          <article>
            <strong>{{ r[k] }}</strong
            ><span>{{ k === "matriculas" ? "matrículas" : k }}</span>
          </article>
        }
      </div>
    }
    <p role="alert">{{ error }}</p>
    <div class="acciones">
      <a class="boton" routerLink="../usuarios">Gestionar usuarios</a
      ><a class="boton sec" routerLink="../cursos">Gestionar cursos</a>
    </div>`,
})
export class Admin {
  r?: Reporte;
  error = "";
  claves: (keyof Reporte)[] = ["usuarios", "cursos", "matriculas", "notas"];
  constructor() {
    inject(CursosService)
      .reporte()
      .subscribe({
        next: (r) => (this.r = r),
        error: (e) => (this.error = mensaje(e)),
      });
  }
}
