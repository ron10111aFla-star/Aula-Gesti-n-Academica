import { ChangeDetectionStrategy } from "@angular/core";
import { Component, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { ActivatedRoute, RouterLink } from "@angular/router";
import { Curso, Nota, Opcion } from "../core/modelos";
import {
  CursosService,
  NotasService,
  VinculosService,
  Participante,
} from "../core/servicios";
import { AuthService, mensaje } from "../core/seguridad";
import { NotaBajaDirective } from "../core/compartido";
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, RouterLink, NotaBajaDirective],
  templateUrl: "./detalle.html",
})
export class Detalle {
  cursos = inject(CursosService);
  notas = inject(NotasService);
  profesor = inject(AuthService).actual?.rol === "PROFESOR";
  id = Number(inject(ActivatedRoute).snapshot.paramMap.get("id"));
  curso?: Curso;
  alumnos: Opcion[] = [];
  filas: Nota[] = [];
  datos = { alumno: 0, numero: 1, nombre: "", calificacion: 0 };
  editando = 0;
  abierto = false;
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
  vincular() {
    this.ocupado = true;
    this.vinculos.agregar(this.id, this.tipo, this.dni).subscribe({
      next: () => {
        this.ocupado = false;
        this.dni = "";
        this.aviso = "Vínculo registrado.";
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
        this.cargar();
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
  cargar() {
    this.notas
      .listar(this.id)
      .subscribe({
        next: (r) => (this.filas = r),
        error: (e) => (this.aviso = mensaje(e)),
      });
  }
  abrir(n?: Nota) {
    this.editando = n?.id || 0;
    this.datos = n
      ? { ...n }
      : {
          alumno: this.alumnos[0]?.id || 0,
          numero: 1,
          nombre: "",
          calificacion: 0,
        };
    this.abierto = true;
  }
  guardar() {
    this.ocupado = true;
    (this.editando
      ? this.notas.editar(this.id, this.editando, this.datos)
      : this.notas.crear(this.id, this.datos)
    ).subscribe({
      next: () => {
        this.ocupado = false;
        this.abierto = false;
        this.aviso = "Nota guardada.";
        this.cargar();
      },
      error: (e) => {
        this.ocupado = false;
        this.aviso = mensaje(e);
      },
    });
  }
  quitar(n: Nota) {
    if (confirm("¿Eliminar esta evaluación?"))
      this.notas.eliminar(this.id, n.id).subscribe({
        next: () => {
          this.abierto = false;
          this.aviso = "Nota eliminada.";
          this.cargar();
        },
        error: (e) => (this.aviso = mensaje(e)),
      });
  }
}
