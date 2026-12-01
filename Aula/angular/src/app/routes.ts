import { inject } from "@angular/core";
import { Routes, Router } from "@angular/router";
import {
  AuthService,
  authGuard,
  loginGuard,
  roleGuard,
} from "./core/seguridad";
export const routes: Routes = [
  {
    path: "login",
    canActivate: [loginGuard],
    loadComponent: () => import("./paginas/login").then((m) => m.Login),
  },
  {
    path: "dashboard",
    canActivate: [authGuard],
    loadComponent: () => import("./paginas/marco").then((m) => m.Marco),
    children: [
      {
        path: "",
        pathMatch: "full",
        redirectTo: () => inject(AuthService).inicio,
      },
      {
        path: "admin",
        data: { roles: ["ADMIN"] },
        canActivate: [roleGuard],
        loadComponent: () => import("./paginas/admin").then((m) => m.Admin),
      },
      {
        path: "profesor",
        data: { roles: ["PROFESOR"] },
        canActivate: [roleGuard],
        loadComponent: () =>
          import("./paginas/profesor").then((m) => m.Profesor),
      },
      {
        path: "estudiante",
        data: { roles: ["ESTUDIANTE"] },
        canActivate: [roleGuard],
        loadComponent: () =>
          import("./paginas/estudiante").then((m) => m.Estudiante),
      },
      {
        path: "usuarios",
        data: { roles: ["ADMIN"] },
        canActivate: [roleGuard],
        loadComponent: () =>
          import("./paginas/usuarios").then((m) => m.Usuarios),
      },
      {
        path: "cursos",
        loadChildren: () =>
          import("./paginas/cursos.routes").then((m) => m.cursosRoutes),
      },
    ],
  },
  {
    path: "denegado",
    loadComponent: () => import("./paginas/aviso").then((m) => m.Aviso),
    data: {
      titulo: "Acceso denegado",
      detalle: "Tu rol no tiene permiso para abrir esta sección.",
    },
  },
  { path: "", pathMatch: "full", redirectTo: "dashboard" },
  {
    path: "**",
    loadComponent: () => import("./paginas/aviso").then((m) => m.Aviso),
    data: {
      titulo: "Página no encontrada",
      detalle: "Revisa la dirección o regresa al panel.",
    },
  },
];
