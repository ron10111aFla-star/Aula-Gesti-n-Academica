import { Routes } from "@angular/router";
export const cursosRoutes: Routes = [
  { path: "", loadComponent: () => import("./cursos").then((m) => m.Cursos) },
  {
    path: ":id",
    loadComponent: () => import("./detalle").then((m) => m.Detalle),
  },
];
