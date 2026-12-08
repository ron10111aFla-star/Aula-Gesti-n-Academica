package pe.idat.aula;

import static org.springframework.http.HttpStatus.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
class Cursos {
  record Curso(
      @NotBlank @Size(max = 150) String nombre,
      @Size(max = 2000) String descripcion,
      @Positive int seccion) {}

  record Nota(
      @Positive int alumno,
      @Min(1) @Max(2) int numero,
      @NotBlank @Size(max = 100) String nombre,
      @NotNull @DecimalMin("0") @DecimalMax("20") @Digits(integer = 2, fraction = 2)
          BigDecimal calificacion) {}

  final JdbcTemplate db;

  Cursos(JdbcTemplate db) {
    this.db = db;
  }

  private boolean rol(Authentication a, String nombre) {
    return a.getAuthorities().stream().anyMatch(r -> r.getAuthority().equals("ROLE_" + nombre));
  }

  private void exigir(Authentication a, String nombre) {
    if (!rol(a, nombre)) throw new ResponseStatusException(FORBIDDEN);
  }

  // Cada subconsulta limita las filas al usuario del JWT verificado.
  private static final String BASE =
      """
      SELECT c.id_curso id,c.nombre,c.descripcion,c.id_seccion seccion,
             CONCAT(s.nombre_seccion,' · ',s.periodo_academico) grupo
      FROM curso c JOIN seccion s USING(id_seccion)
      """;

  private String alcance(Authentication a) {
    if (rol(a, "ADMIN")) return " WHERE ? > 0 ";
    if (rol(a, "PROFESOR"))
      return """
       WHERE c.estado=1 AND s.estado=1 AND EXISTS (SELECT 1 FROM asignacion_curso ac JOIN docente d USING(id_docente)
       WHERE ac.id_curso=c.id_curso AND ac.estado=1 AND d.id_usuario=?)
      """;
    return """
     WHERE c.estado=1 AND s.estado=1 AND EXISTS (SELECT 1 FROM matricula m JOIN alumno al USING(id_alumno)
     WHERE m.id_seccion=c.id_seccion AND m.estado=1 AND al.id_usuario=?)
    """;
  }

  @GetMapping("/cursos")
  List<Map<String, Object>> lista(Authentication a) {
    return db.queryForList(BASE + alcance(a) + " ORDER BY c.nombre", Integer.valueOf(a.getName()));
  }

  @GetMapping("/cursos/{id}")
  Map<String, Object> detalle(@PathVariable int id, Authentication a) {
    var filas =
        db.queryForList(BASE + alcance(a) + " AND c.id_curso=?", Integer.valueOf(a.getName()), id);
    if (filas.isEmpty()) throw new ResponseStatusException(NOT_FOUND);
    return filas.get(0);
  }

  record NuevaSeccion(@NotBlank @Size(max=50) String nombre,
                      @NotBlank @Size(max=20) String periodo,
                      @Positive int capacidad) {}

  @PostMapping("/secciones")
  @ResponseStatus(CREATED)
  @Transactional
  Map<String,Object> crearSeccion(@Valid @RequestBody NuevaSeccion nueva) {
    String nombre = nueva.nombre().trim();
    String periodo = nueva.periodo().trim();
    try {
      db.update("INSERT INTO seccion(nombre_seccion,periodo_academico,capacidad_maxima) VALUES(?,?,?)",
          nombre, periodo, nueva.capacidad());
    } catch (org.springframework.dao.DuplicateKeyException e) {
      throw new ResponseStatusException(CONFLICT, "Ya existe esa sección para el período indicado.");
    }
    return db.queryForMap("""
        SELECT id_seccion id, CONCAT(nombre_seccion,' · ',periodo_academico) nombre FROM seccion
        WHERE nombre_seccion=? AND periodo_academico=?
        """, nombre, periodo);
  }

  @DeleteMapping("/secciones/{id}")
  @ResponseStatus(NO_CONTENT)
  void eliminarSeccion(@PathVariable int id) {
    try {
      if (db.update("DELETE FROM seccion WHERE id_seccion=?", id) == 0)
        throw new ResponseStatusException(NOT_FOUND, "La sección ya no existe.");
    } catch (org.springframework.dao.DataIntegrityViolationException e) {
      throw new ResponseStatusException(CONFLICT, "La sección tiene cursos o matrículas vinculados y se conserva su historial.");
    }
  }

  @GetMapping("/secciones")
  List<Map<String, Object>> secciones() {
    return db.queryForList(
        "SELECT id_seccion id,CONCAT(nombre_seccion,' · ',periodo_academico) nombre FROM seccion"
            + " WHERE estado=1 ORDER BY nombre");
  }

  @PostMapping("/cursos")
  @ResponseStatus(CREATED)
  void crear(@Valid @RequestBody Curso c, Authentication a) {
    exigir(a, "ADMIN");
    db.update(
        "INSERT INTO curso(nombre,descripcion,id_seccion) VALUES(?,?,?)",
        c.nombre().trim(),
        c.descripcion(),
        c.seccion());
  }

  @PutMapping("/cursos/{id}")
  @Transactional
  void editar(@PathVariable int id, @Valid @RequestBody Curso c, Authentication a) {
    exigir(a, "ADMIN");
    var secciones =
        db.queryForList(
            "SELECT id_seccion FROM curso WHERE id_curso=? FOR UPDATE", Integer.class, id);
    if (secciones.isEmpty()) throw new ResponseStatusException(NOT_FOUND);
    if (secciones.get(0) != c.seccion()
        && db.queryForObject("SELECT COUNT(*) FROM nota_curso WHERE id_curso=?", Integer.class, id)
            > 0) throw new ResponseStatusException(CONFLICT, "El curso tiene notas en su sección.");
    db.update(
        "UPDATE curso SET nombre=?,descripcion=?,id_seccion=? WHERE id_curso=?",
        c.nombre().trim(),
        c.descripcion(),
        c.seccion(),
        id);
  }

  @DeleteMapping("/cursos/{id}")
  @ResponseStatus(NO_CONTENT)
  void eliminar(@PathVariable int id, Authentication a) {
    exigir(a, "ADMIN");
    if (db.update("DELETE FROM curso WHERE id_curso=?", id) == 0)
      throw new ResponseStatusException(NOT_FOUND);
  }

  @GetMapping("/cursos/{id}/alumnos")
  List<Map<String, Object>> alumnos(@PathVariable int id, Authentication a) {
    exigir(a, "PROFESOR");
    detalle(id, a);
    return db.queryForList(
        """
        SELECT al.id_alumno id,CONCAT(u.apellido,', ',u.nombre) nombre FROM curso c
        JOIN matricula m ON m.id_seccion=c.id_seccion JOIN alumno al USING(id_alumno)
        JOIN usuario u USING(id_usuario) WHERE c.id_curso=? AND m.estado=1 AND u.estado=1 ORDER BY nombre
        """,
        id);
  }

  @GetMapping("/cursos/{id}/notas")
  List<Map<String, Object>> notas(@PathVariable int id, Authentication a) {
    detalle(id, a);
    String sql =
        """
        SELECT n.id_nota id,n.id_alumno alumno,CONCAT(u.apellido,', ',u.nombre) estudiante,
            n.numero,n.nombre_evaluacion nombre,n.calificacion,
            ROUND(MAX(CASE WHEN n.numero=1 THEN n.calificacion END) OVER(PARTITION BY n.id_alumno)*0.4 +
                  MAX(CASE WHEN n.numero=2 THEN n.calificacion END) OVER(PARTITION BY n.id_alumno)*0.6,2) promedio
        FROM nota_curso n JOIN alumno al USING(id_alumno) JOIN usuario u USING(id_usuario)
        WHERE n.id_curso=? AND n.bimestre=1
        """;
    return rol(a, "ESTUDIANTE")
        ? db.queryForList(sql + " AND u.id_usuario=? ORDER BY n.numero", id, a.getName())
        : db.queryForList(sql + " ORDER BY estudiante,n.numero", id);
  }

  private void validarNota(int id, Nota n, Authentication a) {
    exigir(a, "PROFESOR");
    db.queryForList("SELECT id_curso FROM curso WHERE id_curso=? FOR UPDATE", Integer.class, id);
    if (alumnos(id, a).stream().noneMatch(row -> ((Number) row.get("id")).intValue() == n.alumno()))
      throw new ResponseStatusException(
          BAD_REQUEST, "Seleccione un alumno matriculado en esta sección.");
  }

  @PostMapping("/cursos/{id}/notas")
  @ResponseStatus(CREATED)
  @Transactional
  void agregarNota(@PathVariable int id, @Valid @RequestBody Nota n, Authentication a) {
    validarNota(id, n, a);
    db.update(
        "INSERT INTO nota_curso(id_curso,id_alumno,numero,nombre_evaluacion,calificacion,ponderacion)"
            + " VALUES(?,?,?,?,?,?)",
        id,
        n.alumno(),
        n.numero(),
        n.nombre().trim(),
        n.calificacion(), n.numero()==1?40:60);
  }

  @PutMapping("/cursos/{id}/notas/{nota}")
  @Transactional
  void editarNota(
      @PathVariable int id, @PathVariable int nota, @Valid @RequestBody Nota n, Authentication a) {
    validarNota(id, n, a);
    if (db.update(
            "UPDATE nota_curso SET numero=?,nombre_evaluacion=?,calificacion=?,ponderacion=?,fecha_actualizacion=CURRENT_TIMESTAMP WHERE bimestre=1 AND numero IN (1,2) AND id_curso=? AND"
                + " id_nota=? AND id_alumno=?",
            n.numero(),
            n.nombre().trim(),
            n.calificacion(), n.numero()==1?40:60,
            id,
            nota,
            n.alumno())
        == 0) throw new ResponseStatusException(NOT_FOUND);
  }

  @DeleteMapping("/cursos/{id}/notas/{nota}")
  @ResponseStatus(NO_CONTENT)
  void eliminarNota(@PathVariable int id, @PathVariable int nota, Authentication a) {
    exigir(a, "PROFESOR");
    detalle(id, a);
    if (db.update("DELETE FROM nota_curso WHERE bimestre=1 AND numero IN (1,2) AND id_nota=? AND id_curso=?", nota, id) == 0)
      throw new ResponseStatusException(NOT_FOUND);
  }

  @GetMapping("/reporte")
  Map<String, Object> reporte() {
    return db.queryForMap(
        """
        SELECT (SELECT COUNT(*) FROM usuario) usuarios,(SELECT COUNT(*) FROM curso) cursos,
        (SELECT COUNT(*) FROM matricula WHERE estado=1) matriculas,(SELECT COUNT(*) FROM nota_curso) notas
        """);
  }
}
