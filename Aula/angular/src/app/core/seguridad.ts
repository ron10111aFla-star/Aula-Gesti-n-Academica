import { inject, Injectable } from "@angular/core";
import {
  HttpClient,
  HttpInterceptorFn,
  HttpErrorResponse,
} from "@angular/common/http";
import { Router, CanActivateFn } from "@angular/router";
import { catchError, tap, throwError } from "rxjs";
import { Rol, Sesion } from "./modelos";

@Injectable({ providedIn: "root" })
export class AuthService {
  private http = inject(HttpClient);
  private router = inject(Router);
  private reloj?: ReturnType<typeof setTimeout>;
  constructor() {
    const s = this.actual;
    if (s) this.programar(s);
  }
  get actual(): Sesion | null {
    try {
      const s = JSON.parse(
        sessionStorage.getItem("aula.sesion") || "null",
      ) as Sesion | null;
      if (
        s?.token &&
        s.vence > Date.now() &&
        ["ADMIN", "PROFESOR", "ESTUDIANTE"].includes(s.rol)
      )
        return s;
    } catch {
      /* Almacenamiento vacío o inválido. */
    }
    return null;
  }
  get inicio() {
    return "/dashboard/" + (this.actual?.rol.toLowerCase() || "");
  }
  login(dni: string, password: string) {
    return this.http.post<Sesion>("/api/login", { dni, password }).pipe(
      tap((s) => {
        sessionStorage.setItem("aula.sesion", JSON.stringify(s));
        this.programar(s);
      }),
    );
  }
  private programar(s: Sesion) {
    clearTimeout(this.reloj);
    this.reloj = setTimeout(
      () => this.salir(),
      Math.max(0, s.vence - Date.now()),
    );
  }
  salir() {
    clearTimeout(this.reloj);
    sessionStorage.removeItem("aula.sesion");
    void this.router.navigateByUrl("/login");
  }
}
export const authGuard: CanActivateFn = () =>
  inject(AuthService).actual ? true : inject(Router).parseUrl("/login");
export const loginGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  return auth.actual ? inject(Router).parseUrl(auth.inicio) : true;
};
export const roleGuard: CanActivateFn = (route) => {
  const s = inject(AuthService).actual;
  return s && (route.data["roles"] as Rol[]).includes(s.rol)
    ? true
    : inject(Router).parseUrl(s ? "/denegado" : "/login");
};
export const jwtInterceptor: HttpInterceptorFn = (req, next) => {
  if (!req.url.startsWith("/api/") || req.url === "/api/login")
    return next(req);
  const auth = inject(AuthService),
    router = inject(Router),
    s = auth.actual;
  return next(
    s ? req.clone({ setHeaders: { Authorization: "Bearer " + s.token } }) : req,
  ).pipe(
    catchError((e: HttpErrorResponse) => {
      if (e.status === 401) auth.salir();
      if (e.status === 403) void router.navigateByUrl("/denegado");
      return throwError(() => e);
    }),
  );
};
export function mensaje(e: HttpErrorResponse): string {
  return (
    e.error?.mensaje ||
    (e.status === 0
      ? "Sin conexión con la API."
      : "No se pudo completar la operación (" + e.status + ").")
  );
}
