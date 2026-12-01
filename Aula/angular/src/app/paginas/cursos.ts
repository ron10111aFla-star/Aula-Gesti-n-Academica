import { ChangeDetectionStrategy } from "@angular/core";
import { Component, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { RouterLink } from "@angular/router";
import { Curso, Opcion } from "../core/modelos";
import { CursosService } from "../core/servicios";
import { AuthService, mensaje } from "../core/seguridad";

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, RouterLink],
  templateUrl: "./cursos.html",
})
export class Cursos {
  api = inject(CursosService);
  admin = inject(AuthService).actual?.rol === "ADMIN";
  filas: Curso[] = [];
  secciones: Opcion[] = [];
  datos = { nombre: "", descripcion: "", seccion: 0 };
  id = 0;
  abierto = false;
  aviso = "";
  ocupado = false;
  constructor() {
    this.cargar();
    if (this.admin)
      this.api
        .secciones()
        .subscribe({
          next: (r) => (this.secciones = r),
          error: (e) => (this.aviso = mensaje(e)),
        });
  }
  cargar() {
    this.api
      .listar()
      .subscribe({
        next: (r) => (this.filas = r),
        error: (e) => (this.aviso = mensaje(e)),
      });
  }
  abrir(c?: Curso) {
    this.id = c?.id || 0;
    this.datos = c
      ? { ...c }
      : { nombre: "", descripcion: "", seccion: this.secciones[0]?.id || 0 };
    this.abierto = true;
    this.aviso = "";
  }
  guardar() {
    this.ocupado = true;
    (this.id
      ? this.api.editar(this.id, this.datos)
      : this.api.crear(this.datos)
    ).subscribe({
      next: () => {
        this.ocupado = false;
        this.abierto = false;
        this.aviso = "Curso guardado.";
        this.cargar();
      },
      error: (e) => {
        this.ocupado = false;
        this.aviso = mensaje(e);
      },
    });
  }
  eliminar(c: Curso) {
    if (confirm("¿Eliminar el curso " + c.nombre + "?"))
      this.api.eliminar(c.id).subscribe({
        next: () => {
          this.abierto = false;
          this.aviso = "Curso eliminado.";
          this.cargar();
        },
        error: (e) => (this.aviso = mensaje(e)),
      });
  }
}
