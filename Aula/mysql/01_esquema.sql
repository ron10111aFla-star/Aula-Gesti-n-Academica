CREATE DATABASE IF NOT EXISTS aula_idat CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE aula_idat;

CREATE TABLE IF NOT EXISTS rol (
 id_rol INT PRIMARY KEY, nombre_rol VARCHAR(50) NOT NULL UNIQUE, descripcion TEXT
);
CREATE TABLE IF NOT EXISTS usuario (
 id_usuario INT AUTO_INCREMENT PRIMARY KEY, dni CHAR(8) NOT NULL UNIQUE,
 nombre VARCHAR(100) NOT NULL, apellido VARCHAR(100) NOT NULL, email VARCHAR(150) NOT NULL UNIQUE,
 password_hash VARCHAR(255) NOT NULL, estado BOOLEAN NOT NULL DEFAULT TRUE,
 fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP, id_rol INT NOT NULL, version_token INT NOT NULL DEFAULT 1,
 FOREIGN KEY (id_rol) REFERENCES rol(id_rol)
);
CREATE TABLE IF NOT EXISTS docente (
 id_docente INT AUTO_INCREMENT PRIMARY KEY, id_usuario INT NOT NULL UNIQUE,
 especialidad VARCHAR(150), grado_academico VARCHAR(100), telefono VARCHAR(20),
 FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS alumno (
 id_alumno INT AUTO_INCREMENT PRIMARY KEY, id_usuario INT NOT NULL UNIQUE,
 dni_apoderado CHAR(8), telefono VARCHAR(20), fecha_nacimiento DATE,
 FOREIGN KEY (id_usuario) REFERENCES usuario(id_usuario) ON DELETE CASCADE
);
CREATE TABLE IF NOT EXISTS seccion (
 id_seccion INT AUTO_INCREMENT PRIMARY KEY, nombre_seccion VARCHAR(50) NOT NULL,
 periodo_academico VARCHAR(20) NOT NULL, capacidad_maxima INT NOT NULL, estado BOOLEAN DEFAULT TRUE,
 UNIQUE(nombre_seccion,periodo_academico)
);
CREATE TABLE IF NOT EXISTS curso (
 id_curso INT AUTO_INCREMENT PRIMARY KEY, id_seccion INT NOT NULL, nombre VARCHAR(150) NOT NULL,
 descripcion TEXT, estado BOOLEAN NOT NULL DEFAULT TRUE, fecha_creacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(id_seccion,nombre), FOREIGN KEY (id_seccion) REFERENCES seccion(id_seccion)
);
CREATE TABLE IF NOT EXISTS asignacion_curso (
 id_asignacion INT AUTO_INCREMENT PRIMARY KEY, id_docente INT NOT NULL, id_curso INT NOT NULL,
 estado BOOLEAN DEFAULT TRUE, fecha_asignacion TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 UNIQUE(id_docente,id_curso), FOREIGN KEY (id_docente) REFERENCES docente(id_docente),
 FOREIGN KEY (id_curso) REFERENCES curso(id_curso)
);
CREATE TABLE IF NOT EXISTS matricula (
 id_matricula INT AUTO_INCREMENT PRIMARY KEY, id_alumno INT NOT NULL, id_seccion INT NOT NULL,
 fecha_matricula DATE NOT NULL, estado BOOLEAN DEFAULT TRUE, UNIQUE(id_alumno,id_seccion),
 FOREIGN KEY (id_alumno) REFERENCES alumno(id_alumno), FOREIGN KEY (id_seccion) REFERENCES seccion(id_seccion)
);
CREATE TABLE IF NOT EXISTS nota_curso (
 id_nota INT AUTO_INCREMENT PRIMARY KEY, id_curso INT NOT NULL, id_alumno INT NOT NULL,
 numero TINYINT NOT NULL CHECK(numero BETWEEN 1 AND 3), nombre_evaluacion VARCHAR(100) NOT NULL,
 calificacion DECIMAL(5,2) NOT NULL CHECK(calificacion BETWEEN 0 AND 20),
 ponderacion DECIMAL(5,2) NOT NULL DEFAULT 1 CHECK(ponderacion > 0),
 bimestre TINYINT NOT NULL DEFAULT 1 CHECK(bimestre BETWEEN 1 AND 4),
 fecha_actualizacion TIMESTAMP NULL, fecha_registro TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_nota_bimestre(id_curso,id_alumno,bimestre,numero),
 FOREIGN KEY (id_curso) REFERENCES curso(id_curso), FOREIGN KEY (id_alumno) REFERENCES alumno(id_alumno)
);
