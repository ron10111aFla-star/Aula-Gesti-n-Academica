USE aula_idat;
-- Ejecutar una sola vez en el esquema recién creado.
START TRANSACTION;
INSERT INTO rol VALUES (1,'ADMIN','Administración'),(2,'PROFESOR','Docencia'),(3,'ESTUDIANTE','Estudios');
INSERT INTO usuario (id_usuario,dni,nombre,apellido,email,password_hash,id_rol) VALUES (1,'71000001','Elena','Paredes','admin@aula.test','$2b$10$EeGdYjiXJyzIPNwVbnnrvOI19hxFVHx5RdiofMQUQV4/tW/tzAvNu',1);
INSERT INTO usuario (id_usuario,dni,nombre,apellido,email,password_hash,id_rol) VALUES (2,'71000002','Luis','Reyes','profesor@aula.test','$2b$10$TdYHhNcSzHmHRPCJSLuKIevnf1/oIT1QZC6znLMC24QaqKJtqzIO2',2);
INSERT INTO usuario (id_usuario,dni,nombre,apellido,email,password_hash,id_rol) VALUES (3,'71000003','Ana','Salas','estudiante@aula.test','$2b$10$JWoLkeQzuHbENOlduEEkPuFRKdrSVx9Bn3N0o1qX8EK0iDqCSIrjC',3);
INSERT INTO usuario (id_usuario,dni,nombre,apellido,email,password_hash,id_rol) VALUES (4,'71000004','Diego','León','estudiante2@aula.test','$2b$10$WhdRMQWPbFcRSuKqAlOQc.7TO0.iZI//sjfda8EsIjIq4/f3IXGxe',3);
INSERT INTO docente (id_docente,id_usuario) VALUES (1,2);
INSERT INTO alumno (id_alumno,id_usuario) VALUES (1,3),(2,4);
INSERT INTO seccion VALUES (1,'A','2026-II',30,1),(2,'B','2026-II',30,1);
INSERT INTO curso (id_curso,id_seccion,nombre,descripcion) VALUES (1,1,'Desarrollo de interfaces','Aplicaciones web con Angular'),(2,2,'Base de datos','Modelo relacional y SQL');
INSERT INTO asignacion_curso (id_docente,id_curso) VALUES (1,1);
INSERT INTO matricula (id_alumno,id_seccion,fecha_matricula) VALUES (1,1,CURRENT_DATE),(2,2,CURRENT_DATE);
INSERT INTO nota_curso (id_curso,id_alumno,numero,nombre_evaluacion,calificacion,ponderacion) VALUES (1,1,1,'Parcial',16,40);
INSERT INTO aula_idat.seccion
    (nombre_seccion, periodo_academico, capacidad_maxima, estado)
VALUES
    ('C', '2026-II', 30, 1);
COMMIT;
