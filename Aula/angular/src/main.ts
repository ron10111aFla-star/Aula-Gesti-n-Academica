import { ChangeDetectionStrategy } from "@angular/core";
import { bootstrapApplication } from "@angular/platform-browser";
import { Component, provideZoneChangeDetection } from "@angular/core";
import { RouterOutlet, provideRouter } from "@angular/router";
import { provideHttpClient, withInterceptors } from "@angular/common/http";
import { routes } from "./app/routes";
import { jwtInterceptor } from "./app/core/seguridad";

@Component({
  changeDetection: ChangeDetectionStrategy.Eager,
  selector: "app-root",
  imports: [RouterOutlet],
  template: "<router-outlet />",
})
class App {}
bootstrapApplication(App, {
  providers: [
    provideZoneChangeDetection(),
    provideRouter(routes),
    provideHttpClient(withInterceptors([jwtInterceptor])),
  ],
}).catch(console.error);
