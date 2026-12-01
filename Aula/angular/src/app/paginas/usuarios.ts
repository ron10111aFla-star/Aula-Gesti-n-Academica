import { ChangeDetectionStrategy } from "@angular/core";
import { Component, inject } from "@angular/core";
import { FormsModule } from "@angular/forms";
import { Usuario } from "../core/modelos";
import { UsuariosService } from "../core/servicios";
import { NombreRolPipe } from "../core/compartido";
import { mensaje } from "../core/seguridad";

const nuevo = () => ({
  dni: "",
  nombre: "",
  apellido: "",
  email: "",
  rol: 3,
  password: "",
});
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [FormsModule, NombreRolPipe],
  templateUrl: "./usuarios.html",
})
export class Usuarios {
  api = inject(UsuariosService);
  filas: Usuario[] = [];
  datos = nuevo();
  id = 0;
  abierto = false;
  aviso = "";
  ocupado = false;
  constructor() {
    this.cargar();
  }
  cargar() {
    this.api
      .listar()
      .subscribe({
        next: (r) => (this.filas = r),
        error: (e) => (this.aviso = mensaje(e)),
      });
  }
  abrir(u?: Usuario) {
    this.id = u?.id || 0;
    this.datos = u ? { ...u, password: "" } : nuevo();
    this.abierto = true;
    this.aviso = "";
  }
  guardar() {
    this.ocupado = true;
    const peticion = this.id
      ? this.api.editar(this.id, this.datos)
      : this.api.crear(this.datos);
    peticion.subscribe({
      next: () => {
        this.ocupado = false;
        this.abierto = false;
        this.aviso = "Usuario guardado.";
        this.cargar();
      },
      error: (e) => {
        this.ocupado = false;
        this.aviso = mensaje(e);
      },
    });
  }
  eliminar(u: Usuario) {
    if (confirm("¿Eliminar a " + u.nombre + " " + u.apellido + "?"))
      this.api.eliminar(u.id).subscribe({
        next: () => {
          this.abierto = false;
          this.aviso = "Usuario eliminado.";
          this.cargar();
        },
        error: (e) => (this.aviso = mensaje(e)),
      });
  }
}
