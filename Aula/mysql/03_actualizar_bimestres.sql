-- Para instalaciones existentes. En MySQL Workbench ejecute el archivo completo.
USE aula_idat;
SET @anterior = (SELECT INDEX_NAME FROM INFORMATION_SCHEMA.STATISTICS
  WHERE TABLE_SCHEMA=DATABASE() AND TABLE_NAME='nota_curso' AND NON_UNIQUE=0
  GROUP BY INDEX_NAME HAVING GROUP_CONCAT(COLUMN_NAME ORDER BY SEQ_IN_INDEX)='id_curso,id_alumno,numero');
SET @sql = IF(@anterior IS NULL,'SELECT 1',
  CONCAT('ALTER TABLE nota_curso ADD bimestre TINYINT NOT NULL DEFAULT 1 CHECK(bimestre BETWEEN 1 AND 4), ',
         'ADD fecha_actualizacion TIMESTAMP NULL, ADD UNIQUE KEY uq_nota_bimestre(id_curso,id_alumno,bimestre,numero), ',
         'DROP INDEX `',REPLACE(@anterior,'`','``'),'`'));
PREPARE cambio FROM @sql;
EXECUTE cambio;
DEALLOCATE PREPARE cambio;
UPDATE nota_curso SET ponderacion=CASE numero WHEN 1 THEN 40 WHEN 2 THEN 60 END
WHERE numero IN (1,2) AND id_nota>0;
-- Se preservan los valores, títulos, fechas originales y la tercera evaluación histórica.
