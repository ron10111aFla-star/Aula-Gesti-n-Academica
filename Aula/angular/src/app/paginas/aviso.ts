import { ChangeDetectionStrategy } from "@angular/core";
import { Component, inject } from "@angular/core";
import { ActivatedRoute, RouterLink } from "@angular/router";
@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  imports: [RouterLink],
  template: `<main class="contenido">
    <h1>{{ datos["titulo"] }}</h1>
    <p>{{ datos["detalle"] }}</p>
    <a routerLink="/dashboard">Volver al panel</a>
  </main>`,
})
export class Aviso {
  datos = inject(ActivatedRoute).snapshot.data;
}
