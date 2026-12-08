import { Directive, Input, Pipe, PipeTransform } from "@angular/core";

@Pipe({ name: "nombreRol" })
export class NombreRolPipe implements PipeTransform {
  transform(valor: number | string) {
    return (
      (
        {
          1: "Administrador",
          2: "Profesor",
          3: "Estudiante",
          ADMIN: "Administrador",
          PROFESOR: "Profesor",
          ESTUDIANTE: "Estudiante",
        } as Record<string, string>
      )[valor] || "Sin rol"
    );
  }
}
@Directive({
  selector: "[notaBaja]",
  host: { "[class.nota-baja]": "notaBaja !== null && notaBaja < 11" },
})
export class NotaBajaDirective {
  @Input({ required: true }) notaBaja: number | null = null;
}
