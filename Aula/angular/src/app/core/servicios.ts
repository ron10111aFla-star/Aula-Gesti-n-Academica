import { inject, Injectable } from "@angular/core";
import { HttpClient } from "@angular/common/http";
import { FilaLibreta, Usuario, Curso, Opcion, Nota, Reporte } from "./modelos";

abstract class Recurso<T, W> {
  protected http = inject(HttpClient);
  constructor(protected ruta: string) {}
  listar() {
    return this.http.get<T[]>(this.ruta);
  }
  crear(datos: W) {
    return this.http.post<void>(this.ruta, datos);
  }
  editar(id: number, datos: W) {
    return this.http.put<void>(this.ruta + "/" + id, datos);
  }
  eliminar(id: number) {
    return this.http.delete<void>(this.ruta + "/" + id);
  }
}
@Injectable({ providedIn: "root" })
export class UsuariosService extends Recurso<
  Usuario,
  Omit<Usuario, "id"> & { password: string }
> {
  constructor() {
    super("/api/usuarios");
  }
}
@Injectable({ providedIn: "root" })
export class CursosService extends Recurso<Curso, Omit<Curso, "id" | "grupo">> {
  constructor() {
    super("/api/cursos");
  }
  detalle(id: number) {
    return this.http.get<Curso>(this.ruta + "/" + id);
  }
  eliminarSeccion(id: number) {
    return this.http.delete<void>("/api/secciones/" + id);
  }
  crearSeccion(datos: { nombre: string; periodo: string; capacidad: number }) {
    return this.http.post<Opcion>("/api/secciones", datos);
  }
  secciones() {
    return this.http.get<Opcion[]>("/api/secciones");
  }
  alumnos(id: number) {
    return this.http.get<Opcion[]>(this.ruta + "/" + id + "/alumnos");
  }
  reporte() {
    return this.http.get<Reporte>("/api/reporte");
  }
}
type DatosNota = Pick<Nota, "alumno" | "numero" | "nombre" | "calificacion">;
@Injectable({ providedIn: "root" })
export class NotasService {
  private http = inject(HttpClient);
  private ruta(id: number) {
    return "/api/cursos/" + id + "/notas";
  }
  listar(id: number) {
    return this.http.get<Nota[]>(this.ruta(id));
  }
  crear(id: number, n: DatosNota) {
    return this.http.post<void>(this.ruta(id), n);
  }
  editar(id: number, nota: number, n: DatosNota) {
    return this.http.put<void>(this.ruta(id) + "/" + nota, n);
  }
  eliminar(id: number, nota: number) {
    return this.http.delete<void>(this.ruta(id) + "/" + nota);
  }
}

export interface Participante {
  dni: string;
  nombre: string;
  perfil: string;
}
@Injectable({ providedIn: "root" })
export class VinculosService {
  private http = inject(HttpClient);
  listar(curso: number) {
    return this.http.get<Participante[]>(
      "/api/gestion/cursos/" + curso + "/participantes",
    );
  }
  retirar(curso: number, tipo: "docentes" | "matriculas", dni: string) {
    return this.http.delete<void>("/api/gestion/cursos/" + curso + "/" + tipo + "/" + encodeURIComponent(dni));
  }
  agregar(curso: number, tipo: "docentes" | "matriculas", dni: string) {
    return this.http.post<void>("/api/gestion/cursos/" + curso + "/" + tipo, {
      dni,
    });
  }
}

@Injectable({ providedIn: "root" })
export class LibretaService {
  private http = inject(HttpClient);

  private ruta(curso: number) {
    return "/api/cursos/" + curso + "/libreta";
  }

  listar(curso: number) {
    return this.http.get<FilaLibreta[]>(this.ruta(curso));
  }

  guardar(curso: number, fila: FilaLibreta, parcial: number | null, examenFinal: number | null) {
    return this.http.put<void>(this.ruta(curso) + "/" + fila.alumno + "/" + fila.bimestre, {
      parcial,
      examenFinal,
      parcialAnterior: fila.parcial,
      finalAnterior: fila.examenFinal
    });
  }
}
