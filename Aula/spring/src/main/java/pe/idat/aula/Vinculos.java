package pe.idat.aula;

import static org.springframework.http.HttpStatus.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/gestion/cursos/{curso}")
class Vinculos {
  record Persona(@NotNull @Pattern(regexp = "[0-9]{8}") String dni) {}

  private final JdbcTemplate db;

  Vinculos(JdbcTemplate db) {
    this.db = db;
  }

  @GetMapping("/participantes")
  List<Map<String, Object>> participantes(@PathVariable int curso) {
    return db.queryForList(
        """
        SELECT u.dni,CONCAT(u.apellido,', ',u.nombre) nombre,'Profesor' perfil
        FROM asignacion_curso ac JOIN docente d USING(id_docente) JOIN usuario u USING(id_usuario)
        WHERE ac.id_curso=? AND ac.estado=1
        UNION ALL
        SELECT u.dni,CONCAT(u.apellido,', ',u.nombre),'Estudiante'
        FROM curso c JOIN matricula m USING(id_seccion) JOIN alumno al USING(id_alumno)
        JOIN usuario u USING(id_usuario) WHERE c.id_curso=? AND m.estado=1 ORDER BY perfil,nombre
        """,
        curso,
        curso);
  }

  @PostMapping("/docentes")
  @ResponseStatus(CREATED)
  void asignar(@PathVariable int curso, @Valid @RequestBody Persona persona) {
    int cantidad =
        db.update(
            """
            INSERT INTO asignacion_curso(id_docente,id_curso)
            SELECT d.id_docente,? FROM docente d JOIN usuario u USING(id_usuario)
            WHERE u.dni=? AND u.estado=1
            """,
            curso,
            persona.dni());
    if (cantidad == 0)
      throw new ResponseStatusException(
          BAD_REQUEST, "No se encontró un profesor activo con ese DNI.");
  }

  @PostMapping("/matriculas")
  @ResponseStatus(CREATED)
  @Transactional
  void matricular(@PathVariable int curso, @Valid @RequestBody Persona persona) {
    var secciones =
        db.queryForList(
            """
            SELECT s.id_seccion,s.capacidad_maxima FROM curso c JOIN seccion s USING(id_seccion)
            WHERE c.id_curso=? AND s.estado=1 FOR UPDATE
            """,
            curso);
    if (secciones.isEmpty()) throw new ResponseStatusException(NOT_FOUND);
    int seccion = ((Number) secciones.get(0).get("id_seccion")).intValue();
    int capacidad = ((Number) secciones.get(0).get("capacidad_maxima")).intValue();
    if (db.queryForObject(
            "SELECT COUNT(*) FROM matricula WHERE id_seccion=? AND estado=1",
            Integer.class,
            seccion)
        >= capacidad)
      throw new ResponseStatusException(CONFLICT, "La sección alcanzó su capacidad máxima.");
    int cantidad =
        db.update(
            """
            INSERT INTO matricula(id_alumno,id_seccion,fecha_matricula)
            SELECT a.id_alumno,?,CURRENT_DATE FROM alumno a JOIN usuario u USING(id_usuario)
            WHERE u.dni=? AND u.estado=1
            """,
            seccion,
            persona.dni());
    if (cantidad == 0)
      throw new ResponseStatusException(
          BAD_REQUEST, "No se encontró un estudiante activo con ese DNI.");
  }
}
