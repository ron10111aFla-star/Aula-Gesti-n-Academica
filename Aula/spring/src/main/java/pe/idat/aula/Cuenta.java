package pe.idat.aula;

import static org.springframework.http.HttpStatus.*;

import io.jsonwebtoken.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.time.Instant;
import java.util.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api")
class Cuenta {
  record Login(@Pattern(regexp = "[0-9]{8}") @NotNull String dni, @NotBlank String password) {}

  final JdbcTemplate db;
  final BCryptPasswordEncoder encoder;
  final Seguridad seguridad;

  Cuenta(JdbcTemplate db, BCryptPasswordEncoder encoder, Seguridad seguridad) {
    this.db = db;
    this.encoder = encoder;
    this.seguridad = seguridad;
  }

  @PostMapping("/login")
  Map<String, Object> login(@Valid @RequestBody Login datos) {
    var cuentas =
        db.queryForList(
            """
            SELECT id_usuario, nombre, nombre_rol, version_token, password_hash FROM usuario
            JOIN rol USING(id_rol) WHERE dni=? AND estado=1
            """,
            datos.dni());
    if (cuentas.isEmpty()
        || !encoder.matches(datos.password(), (String) cuentas.get(0).get("password_hash")))
      throw new ResponseStatusException(UNAUTHORIZED);
    var u = cuentas.get(0);
    var fin = Instant.now().plusSeconds(3600);
    String token =
        Jwts.builder()
            .setSubject(u.get("id_usuario").toString())
            .claim("ver", u.get("version_token"))
            .setIssuedAt(new Date())
            .setExpiration(Date.from(fin))
            .signWith(seguridad.key, SignatureAlgorithm.HS256)
            .compact();
    return Map.of(
        "token",
        token,
        "nombre",
        u.get("nombre"),
        "rol",
        u.get("nombre_rol"),
        "vence",
        fin.toEpochMilli());
  }
}
