import { ChangeDetectionStrategy } from "@angular/core";
import { Component, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Router } from "@angular/router";
import { AuthService } from "../core/seguridad";
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule],
  template: ` <main class="acceso">
    <section class="portada">
      <strong class="marca">IDAT · Aula</strong>
      <div>
        <small>Institución educativa</small>
        <h1>Gestión<br />académica</h1>
        <p>Cursos, usuarios y evaluaciones</p>
      </div>
    </section>
    <section class="ingreso">
      <h2>Iniciar sesión</h2>
      <form #f="ngForm" (ngSubmit)="entrar()">
        <label
          >DNI<input
            name="dni"
            [(ngModel)]="dni"
            required
            pattern="[0-9]{8}"
            maxlength="8"
            inputmode="numeric"
            autocomplete="username"
        /></label>
        <label
          >Contraseña<input
            name="password"
            [(ngModel)]="password"
            required
            type="password"
            autocomplete="current-password"
        /></label>
        <button [disabled]="f.invalid || ocupado">Ingresar</button>
        <p role="alert">{{ error }}</p>
      </form>
    </section>
  </main>`,
})
export class Login {
  dni = "";
  password = "";
  error = "";
  ocupado = false;
  auth = inject(AuthService);
  router = inject(Router);
  entrar() {
    this.ocupado = true;
    this.error = "";
    this.auth.login(this.dni, this.password).subscribe({
      next: () => void this.router.navigateByUrl(this.auth.inicio),
      error: (e) => {
        this.ocupado = false;
        this.error =
          e.status === 401
            ? "DNI o contraseña incorrectos."
            : "No se pudo conectar con el servicio de acceso.";
      },
    });
  }
}
