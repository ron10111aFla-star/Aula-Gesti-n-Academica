export type Rol = "ADMIN" | "PROFESOR" | "ESTUDIANTE";
export interface Sesion {
  token: string;
  nombre: string;
  rol: Rol;
  vence: number;
}
export interface Usuario {
  id: number;
  dni: string;
  nombre: string;
  apellido: string;
  email: string;
  rol: number;
}
export interface Curso {
  id: number;
  nombre: string;
  descripcion: string;
  seccion: number;
  grupo: string;
}
export interface Opcion {
  id: number;
  nombre: string;
}
export interface Nota {
  id: number;
  alumno: number;
  estudiante: string;
  numero: number;
  nombre: string;
  calificacion: number;
  promedio: number;
}
export interface Reporte {
  usuarios: number;
  cursos: number;
  matriculas: number;
  notas: number;
}
