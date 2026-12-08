import { ChangeDetectionStrategy, Component, Input, OnChanges, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { DatePipe } from "@angular/common";
import { FilaLibreta } from "../core/modelos";
import { LibretaService } from "../core/servicios";
import { NotaBajaDirective } from "../core/compartido";
import { AuthService, mensaje } from "../core/seguridad";

@Component({
  selector: "aula-libreta",
  imports: [FormsModule, DatePipe, NotaBajaDirective],
  changeDetection: ChangeDetectionStrategy.Eager,
  templateUrl: "./libreta.html",
  styleUrl: "./libreta.css"
})
export class Libreta implements OnChanges {
  @Input({required:true}) curso!: number;
  @Input() revision = 0;
  private libreta = inject(LibretaService);
  editable = ["ADMIN","PROFESOR"].includes(inject(AuthService).actual?.rol ?? "");
  filas: FilaLibreta[] = [];
  bimestre = 1;
  alumno = 0;
  editando?: FilaLibreta;
  parcial: number | null = null;
  final: number | null = null;
  ocupado = false;
  aviso = "";
  get visibles() { return this.filas.filter(f => f.bimestre === this.bimestre); }
  get serie() { return this.filas.filter(f => f.alumno === this.alumno); }
  ngOnChanges() { this.cargar(); }
  cargar() {
    this.libreta.listar(this.curso).subscribe({
      next: filas => {
        this.filas = filas;
        if (!filas.some(f => f.alumno === this.alumno)) this.alumno = filas[0]?.alumno ?? 0;
      },
      error: e => this.aviso = mensaje(e)
    });
  }
  editar(f: FilaLibreta) {
    this.editando = f;
    this.alumno = f.alumno;
    this.parcial = f.parcial;
    this.final = f.examenFinal;
    this.aviso = "";
  }
  guardar() {
    const f = this.editando;
    if (!f || this.ocupado) return;
    this.ocupado = true;
    this.libreta.guardar(this.curso, f, this.parcial, this.final).subscribe({
      next: () => {
        this.ocupado = false;
        this.editando = undefined;
        this.aviso = "Notas guardadas.";
        this.cargar();
      },
      error: e => {
        this.ocupado = false;
        this.aviso = mensaje(e);
        if (e.status === 409) { this.editando = undefined; this.cargar(); }
      }
    });
  }
  y(n: number) { return 155 - n * 6; }
}
