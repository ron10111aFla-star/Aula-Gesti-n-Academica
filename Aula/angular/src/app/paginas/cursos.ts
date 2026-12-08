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
  creandoSeccion = false;
  seccionNueva = { nombre: "", periodo: "", capacidad: 30 };
  eliminarSeccion() {
    const seccion = this.secciones.find(s => s.id === this.datos.seccion);
    if (!seccion || this.ocupado || !confirm("¿Eliminar definitivamente la sección " + seccion.nombre + "?")) return;
    this.ocupado = true;
    this.api.eliminarSeccion(seccion.id).subscribe({
      next: () => {
        this.secciones = this.secciones.filter(s => s.id !== seccion.id);
        this.datos.seccion = 0;
        this.ocupado = false;
        this.aviso = "Sección eliminada: " + seccion.nombre + ".";
      },
      error: e => { this.ocupado = false; this.aviso = mensaje(e); }
    });
  }
  iniciarSeccion() {
    this.seccionNueva = { nombre: "", periodo: "", capacidad: 30 };
    this.creandoSeccion = true;
    this.aviso = "";
  }
  guardarSeccion() {
    if (this.ocupado) return;
    this.ocupado = true;
    this.api.crearSeccion(this.seccionNueva).subscribe({
      next: seccion => {
        this.secciones = [...this.secciones, seccion].sort((a,b) => a.nombre.localeCompare(b.nombre));
        this.datos.seccion = seccion.id;
        this.creandoSeccion = false;
        this.ocupado = false;
        this.aviso = "Sección creada: " + seccion.nombre + ".";
      },
      error: e => { this.ocupado = false; this.aviso = mensaje(e); }
    });
  }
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
    this.creandoSeccion = false;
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
