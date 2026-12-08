import { ChangeDetectionStrategy } from "@angular/core";
import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink],
  template: `<small>Gestión académica</small>
    <h1>Panel docente</h1>
    <p>
      Consulta los alumnos de tus cursos y registra el parcial y el examen final de cada bimestre.
    </p>
    <a class="boton" routerLink="../cursos">Ver mis cursos</a>`,
})
export class Profesor {}
