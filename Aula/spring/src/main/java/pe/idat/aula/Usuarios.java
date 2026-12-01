package pe.idat.aula;

import static org.springframework.http.HttpStatus.*;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.nio.charset.StandardCharsets;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/usuarios")
class Usuarios {
  record Datos(
      @NotBlank @Pattern(regexp = "[0-9]{8}") String dni,
      @NotBlank @Size(max = 100) String nombre,
      @NotBlank @Size(max = 100) String apellido,
      @Email @NotBlank @Size(max = 150) String email,
      @NotNull @Min(1) @Max(3) Integer rol,
      String password) {}

  private final JdbcTemplate db;
  private final BCryptPasswordEncoder encoder;

  Usuarios(JdbcTemplate db, BCryptPasswordEncoder encoder) {
    this.db = db;
    this.encoder = encoder;
  }

  @GetMapping
  List<Map<String, Object>> listar() {
    return db.queryForList(
        """
        SELECT id_usuario AS id,dni,nombre,apellido,email,id_rol AS rol
        FROM usuario ORDER BY apellido,nombre,id_usuario
        """);
  }

  private String hash(String password) {
    if (password == null
        || password.isBlank()
        || password.length() < 8
        || password.getBytes(StandardCharsets.UTF_8).length > 72)
      throw new ResponseStatusException(BAD_REQUEST, "Use entre 8 caracteres y 72 bytes.");
    return encoder.encode(password);
  }

  @PostMapping
  @ResponseStatus(CREATED)
  @Transactional
  void crear(@Valid @RequestBody Datos u) {
    db.update(
        "INSERT INTO usuario(dni,nombre,apellido,email,id_rol,password_hash) VALUES(?,?,?,?,?,?)",
        u.dni(),
        u.nombre().trim(),
        u.apellido().trim(),
        u.email().trim(),
        u.rol(),
        hash(u.password()));
    if (u.rol() == 2) db.update("INSERT INTO docente(id_usuario) VALUES(LAST_INSERT_ID())");
    if (u.rol() == 3) db.update("INSERT INTO alumno(id_usuario) VALUES(LAST_INSERT_ID())");
  }

  @PutMapping("/{id}")
  @Transactional
  void editar(@PathVariable int id, @Valid @RequestBody Datos u) {
    var roles =
        db.queryForList(
            "SELECT id_rol FROM usuario WHERE id_usuario=? FOR UPDATE", Integer.class, id);
    if (roles.isEmpty()) throw new ResponseStatusException(NOT_FOUND);
    if (!roles.get(0).equals(u.rol()))
      throw new ResponseStatusException(CONFLICT, "El rol pertenece al perfil académico.");
    db.update(
        "UPDATE usuario SET dni=?,nombre=?,apellido=?,email=? WHERE id_usuario=?",
        u.dni(),
        u.nombre().trim(),
        u.apellido().trim(),
        u.email().trim(),
        id);
    if (u.password() != null && !u.password().isEmpty())
      db.update(
          "UPDATE usuario SET password_hash=?,version_token=version_token+1 WHERE id_usuario=?",
          hash(u.password()),
          id);
  }

  @DeleteMapping("/{id}")
  @ResponseStatus(NO_CONTENT)
  void eliminar(@PathVariable int id, Authentication auth) {
    if (Integer.toString(id).equals(auth.getName()))
      throw new ResponseStatusException(CONFLICT, "La cuenta en uso debe conservarse.");
    if (db.update("DELETE FROM usuario WHERE id_usuario=?", id) == 0)
      throw new ResponseStatusException(NOT_FOUND);
  }
}
