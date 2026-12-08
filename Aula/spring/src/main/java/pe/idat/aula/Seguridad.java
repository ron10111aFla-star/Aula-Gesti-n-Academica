package pe.idat.aula;

import io.jsonwebtoken.*;
import io.jsonwebtoken.security.Keys;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.*;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.security.Key;
import java.util.*;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.*;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.filter.OncePerRequestFilter;

@Configuration
class Seguridad {
  final Key key;
  final JdbcTemplate db;

  Seguridad(@Value("${aula.jwt.secret}") String secret, JdbcTemplate db) {
    this.key = Keys.hmacShaKeyFor(secret.getBytes(StandardCharsets.UTF_8));
    this.db = db;
  }

  @Bean
  BCryptPasswordEncoder encoder() {
    return new BCryptPasswordEncoder();
  }

  @Bean
  SecurityFilterChain chain(HttpSecurity http) throws Exception {
    return http.csrf(c -> c.disable())
        .sessionManagement(s -> s.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
        .authorizeHttpRequests(
            a ->
                a.requestMatchers("/api/login")
                    .permitAll()
                    .requestMatchers(
                        "/api/usuarios/**", "/api/gestion/**", "/api/reporte", "/api/secciones", "/api/secciones/**")
                    .hasRole("ADMIN")
                    .requestMatchers("/api/**")
                    .authenticated()
                    .anyRequest()
                    .denyAll())
        .exceptionHandling(
            e ->
                e.authenticationEntryPoint((q, r, x) -> r.setStatus(401))
                    .accessDeniedHandler((q, r, x) -> r.setStatus(403)))
        .addFilterBefore(
            new OncePerRequestFilter() {
              @Override
              protected void doFilterInternal(
                  HttpServletRequest req, HttpServletResponse res, FilterChain chain)
                  throws IOException, ServletException {
                String header = req.getHeader("Authorization");
                if (header != null && header.startsWith("Bearer ")) {
                  try {
                    Claims c =
                        Jwts.parserBuilder()
                            .setSigningKey(key)
                            .build()
                            .parseClaimsJws(header.substring(7))
                            .getBody();
                    var roles =
                        db.queryForList(
                            """
                            SELECT nombre_rol FROM usuario JOIN rol USING(id_rol)
                            WHERE id_usuario=? AND version_token=? AND estado=1
                            """,
                            String.class,
                            Integer.valueOf(c.getSubject()),
                            c.get("ver", Integer.class));
                    if (roles.size() == 1) {
                      var auth =
                          new UsernamePasswordAuthenticationToken(
                              c.getSubject(),
                              null,
                              List.of(new SimpleGrantedAuthority("ROLE_" + roles.get(0))));
                      SecurityContextHolder.getContext().setAuthentication(auth);
                    }
                  } catch (JwtException | IllegalArgumentException ignored) {
                    // Spring Security responderá 401 cuando la ruta requiera sesión.
                  }
                }
                chain.doFilter(req, res);
              }
            },
            UsernamePasswordAuthenticationFilter.class)
        .build();
  }
}
