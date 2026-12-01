import { ChangeDetectionStrategy } from "@angular/core";
import { Component } from "@angular/core";
import { RouterLink } from "@angular/router";
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink],
  template: `<small>Gestión académica</small>
    <h1>Panel del estudiante</h1>
    <p>Consulta los cursos de tu sección, las calificaciones y tu promedio.</p>
    <a class="boton" routerLink="../cursos">Ver mis cursos</a>`,
})
export class Estudiante {}
