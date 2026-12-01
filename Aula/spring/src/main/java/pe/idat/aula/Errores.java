package pe.idat.aula;

import java.util.Map;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.*;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
class Errores {
  @ExceptionHandler(DataIntegrityViolationException.class)
  ResponseEntity<?> conflicto() {
    return ResponseEntity.status(409)
        .body(
            Map.of(
                "mensaje",
                "Registro duplicado o relacionado con otros datos. Revise las dependencias."));
  }

  @ExceptionHandler(ResponseStatusException.class)
  ResponseEntity<?> controlado(ResponseStatusException e) {
    String mensaje = e.getReason();
    return ResponseEntity.status(e.getStatusCode())
        .body(Map.of("mensaje", mensaje == null ? "Operación no disponible." : mensaje));
  }

  @ExceptionHandler(MethodArgumentNotValidException.class)
  ResponseEntity<?> validar(MethodArgumentNotValidException e) {
    return ResponseEntity.badRequest()
        .body(
            Map.of(
                "mensaje",
                "Revise el campo "
                    + e.getBindingResult().getFieldErrors().get(0).getField()
                    + "."));
  }
}
