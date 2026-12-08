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

export interface FilaLibreta {
  alumno: number;
  estudiante: string;
  bimestre: number;
  parcial: number | null;
  examenFinal: number | null;
  resultado: number | null;
  registroParcial: number | null;
  registroFinal: number | null;
  edicionParcial: number | null;
  edicionFinal: number | null;
  historica: number | null;
  tituloHistorico: string | null;
}
