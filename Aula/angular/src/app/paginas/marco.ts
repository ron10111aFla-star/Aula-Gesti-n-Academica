import { ChangeDetectionStrategy } from "@angular/core";
import { Component, inject } from "@angular/core";
import { RouterLink, RouterLinkActive, RouterOutlet } from "@angular/router";
import { AuthService } from "../core/seguridad";
import { NombreRolPipe } from "../core/compartido";
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink, RouterLinkActive, RouterOutlet, NombreRolPipe],
  template: ` <header>
      <a class="marca" [routerLink]="auth.inicio">IDAT · Aula</a>
      <nav>
        <a [routerLink]="auth.inicio" routerLinkActive="activo">Panel</a
        ><a routerLink="/dashboard/cursos" routerLinkActive="activo">Cursos</a>
        @if (auth.actual?.rol === "ADMIN") {
          <a routerLink="/dashboard/usuarios" routerLinkActive="activo"
            >Usuarios</a
          >
        }
      </nav>
      <span class="identidad"
        >{{ auth.actual?.nombre }} ·
        {{ auth.actual?.rol || "" | nombreRol }}</span
      ><button class="sec" (click)="auth.salir()">Salir</button>
    </header>
    <main class="contenido"><router-outlet /></main>`,
})
export class Marco {
  auth = inject(AuthService);
}
