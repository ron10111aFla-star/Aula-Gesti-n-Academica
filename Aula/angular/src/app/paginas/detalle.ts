import { ChangeDetectionStrategy } from "@angular/core";
import { Component, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { Curso, Opcion } from "../core/modelos";
import {
  CursosService,
  VinculosService,
  Participante,
} from "../core/servicios";
import { AuthService, mensaje } from "../core/seguridad";
import { Libreta } from "./libreta";
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, RouterLink, Libreta],
  templateUrl: "./detalle.html",
})
export class Detalle {
  cursos = inject(CursosService);
  revision = 0;
  profesor = inject(AuthService).actual?.rol === "PROFESOR";
  id = Number(inject(ActivatedRoute).snapshot.paramMap.get("id"));
  curso?: Curso;
  alumnos: Opcion[] = [];
  ocupado = false;
  aviso = "";
  admin = inject(AuthService).actual?.rol === "ADMIN";
  vinculos = inject(VinculosService);
  participantes: Participante[] = [];
  dni = "";
  tipo: "docentes" | "matriculas" = "docentes";
  cargarParticipantes() {
    this.vinculos
      .listar(this.id)
      .subscribe({
        next: (r) => (this.participantes = r),
        error: (e) => (this.aviso = mensaje(e)),
      });
  }
  retirar(p: Participante) {
    const docente = p.perfil === "Profesor";
    const alcance = docente ? "del curso " + this.curso?.nombre : "de todos los cursos de la sección " + this.curso?.grupo;
    if (!confirm("¿Retirar a " + p.nombre + " " + alcance + "? La cuenta y las notas se conservan.")) return;
    this.ocupado = true;
    this.vinculos.retirar(this.id, docente ? "docentes" : "matriculas", p.dni).subscribe({
      next: () => {
        this.ocupado = false;
        this.aviso = docente ? "Profesor retirado del curso." : "Matrícula retirada de la sección.";
        this.revision++;
        this.cargarParticipantes();
      },
      error: e => { this.ocupado = false; this.aviso = mensaje(e); }
    });
  }
  vincular() {
    this.ocupado = true;
    this.vinculos.agregar(this.id, this.tipo, this.dni).subscribe({
      next: () => {
        this.ocupado = false;
        this.dni = "";
        this.aviso = "Vínculo registrado.";
        this.revision++;
        this.cargarParticipantes();
      },
      error: (e) => {
        this.ocupado = false;
        this.aviso = mensaje(e);
      },
    });
  }
  constructor() {
    this.cursos.detalle(this.id).subscribe({
      next: (c) => {
        this.curso = c;

        if (this.admin) this.cargarParticipantes();
        if (this.profesor)
          this.cursos
            .alumnos(this.id)
            .subscribe({
              next: (r) => (this.alumnos = r),
              error: (e) => (this.aviso = mensaje(e)),
            });
      },
      error: (e) =>
        (this.aviso =
          e.status === 404
            ? "Curso no disponible para tu cuenta."
            : mensaje(e)),
    });
  }
}
