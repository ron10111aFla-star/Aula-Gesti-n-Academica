package pe.idat.aula;

import static org.springframework.http.HttpStatus.*;
import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

@RestController
@RequestMapping("/api/cursos/{curso}/libreta")
class Libreta {
  private final JdbcTemplate db;
  private final Cursos cursos;
  Libreta(JdbcTemplate db, Cursos cursos) { this.db=db; this.cursos=cursos; }

  record Cambio(@DecimalMin("0") @DecimalMax("20") @Digits(integer=2,fraction=2) BigDecimal parcial,
                @DecimalMin("0") @DecimalMax("20") @Digits(integer=2,fraction=2) BigDecimal examenFinal,
                BigDecimal parcialAnterior, BigDecimal finalAnterior) {}

  private boolean estudiante(Authentication a) {
    return a.getAuthorities().stream().anyMatch(r -> r.getAuthority().equals("ROLE_ESTUDIANTE"));
  }
  @GetMapping
  List<Map<String,Object>> consultar(@PathVariable int curso, Authentication a) {
    cursos.detalle(curso,a);
    // La matrícula origina las filas incluso cuando aún no existe ninguna nota.
    String sql="""
      SELECT al.id_alumno alumno, CONCAT(u.apellido,', ',u.nombre) estudiante, b.bimestre,
        p.calificacion parcial, f.calificacion examenFinal,
        ROUND(p.calificacion*0.40+f.calificacion*0.60,2) resultado,
        UNIX_TIMESTAMP(p.fecha_registro)*1000 registroParcial, UNIX_TIMESTAMP(f.fecha_registro)*1000 registroFinal,
        UNIX_TIMESTAMP(p.fecha_actualizacion)*1000 edicionParcial, UNIX_TIMESTAMP(f.fecha_actualizacion)*1000 edicionFinal,
        h.calificacion historica, h.nombre_evaluacion tituloHistorico
      FROM curso c JOIN matricula m USING(id_seccion) JOIN alumno al USING(id_alumno)
      JOIN usuario u USING(id_usuario)
      CROSS JOIN (SELECT 1 bimestre UNION ALL SELECT 2 UNION ALL SELECT 3 UNION ALL SELECT 4) b
      LEFT JOIN nota_curso p ON p.id_curso=c.id_curso AND p.id_alumno=al.id_alumno AND p.bimestre=b.bimestre AND p.numero=1
      LEFT JOIN nota_curso f ON f.id_curso=c.id_curso AND f.id_alumno=al.id_alumno AND f.bimestre=b.bimestre AND f.numero=2
      LEFT JOIN nota_curso h ON h.id_curso=c.id_curso AND h.id_alumno=al.id_alumno AND h.bimestre=b.bimestre AND h.numero=3
      WHERE c.id_curso=? AND m.estado=1 AND u.estado=1
      """;
    String orden=" ORDER BY estudiante,al.id_alumno,b.bimestre";
    return estudiante(a)?db.queryForList(sql+" AND u.id_usuario=?"+orden,curso,a.getName()):db.queryForList(sql+orden,curso);
  }

  @PutMapping("/{alumno}/{bimestre}") @Transactional
  void guardar(@PathVariable int curso,@PathVariable int alumno,@PathVariable int bimestre,
               @Valid @RequestBody Cambio cambio,Authentication a) {
    if(estudiante(a)) throw new ResponseStatusException(FORBIDDEN);
    if(bimestre<1 || bimestre>4) throw new ResponseStatusException(BAD_REQUEST,"Bimestre fuera de rango.");
    db.queryForList("SELECT id_curso FROM curso WHERE id_curso=? FOR UPDATE",Integer.class,curso);
    cursos.detalle(curso,a);
    if(db.queryForObject("""
      SELECT COUNT(*) FROM curso c JOIN matricula m USING(id_seccion) JOIN alumno al USING(id_alumno)
      JOIN usuario u USING(id_usuario) WHERE c.id_curso=? AND m.id_alumno=? AND m.estado=1 AND u.estado=1
      """,Integer.class,curso,alumno)==0) throw new ResponseStatusException(NOT_FOUND);
    aplicar(curso,alumno,bimestre,1,cambio.parcial(),cambio.parcialAnterior());
    aplicar(curso,alumno,bimestre,2,cambio.examenFinal(),cambio.finalAnterior());
  }

  private void aplicar(int curso,int alumno,int bimestre,int numero,BigDecimal nueva,BigDecimal anterior) {
    var filas=db.queryForList("""
      SELECT calificacion FROM nota_curso WHERE id_curso=? AND id_alumno=? AND bimestre=? AND numero=? FOR UPDATE
      """,BigDecimal.class,curso,alumno,bimestre,numero);
    BigDecimal actual=filas.isEmpty()?null:filas.get(0);
    if(iguales(actual,nueva)) return;
    if(!iguales(actual,anterior)) throw new ResponseStatusException(CONFLICT,"Otro usuario editó esta nota. Recargue el curso.");
    if(nueva==null)
      db.update("DELETE FROM nota_curso WHERE id_curso=? AND id_alumno=? AND bimestre=? AND numero=?",curso,alumno,bimestre,numero);
    else if(actual==null)
      db.update("""
        INSERT INTO nota_curso(id_curso,id_alumno,bimestre,numero,nombre_evaluacion,calificacion,ponderacion)
        VALUES(?,?,?,?,?,?,?)
        """,curso,alumno,bimestre,numero,numero==1?"Parcial":"Final",nueva,numero==1?40:60);
    else db.update("""
      UPDATE nota_curso SET calificacion=?,fecha_actualizacion=CURRENT_TIMESTAMP
      WHERE id_curso=? AND id_alumno=? AND bimestre=? AND numero=?
      """,nueva,curso,alumno,bimestre,numero);
  }
  private boolean iguales(BigDecimal a,BigDecimal b) {return a==null?b==null:b!=null && a.compareTo(b)==0;}
}
