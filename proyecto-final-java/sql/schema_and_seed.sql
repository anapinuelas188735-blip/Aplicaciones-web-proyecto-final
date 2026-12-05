-- ============================================================================
-- Script SQL: Sistema de Apartado y Disponibilidad de Aulas
-- Base de datos relacional: MySQL 8.0+ / MariaDB 10.6+
-- Cumple: >= 3 entidades relacionadas, 2 roles de usuario y contraseñas con hash
-- ============================================================================

DROP DATABASE IF EXISTS sistema_aulas_itson;
CREATE DATABASE sistema_aulas_itson
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE sistema_aulas_itson;

-- ----------------------------------------------------------------------------
-- 1. Tabla de Roles
-- ----------------------------------------------------------------------------
CREATE TABLE roles (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(30) NOT NULL UNIQUE,
    descripcion VARCHAR(150) NOT NULL
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 2. Tabla de Usuarios (contraseñas cifradas con SHA-256, nunca en texto plano)
-- ----------------------------------------------------------------------------
CREATE TABLE usuarios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    rol_id INT NOT NULL,
    username VARCHAR(60) NOT NULL UNIQUE,
    nombre_completo VARCHAR(120) NOT NULL,
    email VARCHAR(120) NOT NULL UNIQUE,
    password_hash CHAR(64) NOT NULL,
    activo TINYINT(1) NOT NULL DEFAULT 1,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_usuarios_rol FOREIGN KEY (rol_id) REFERENCES roles(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 3. Tabla de Edificios
-- ----------------------------------------------------------------------------
CREATE TABLE edificios (
    id INT AUTO_INCREMENT PRIMARY KEY,
    nombre VARCHAR(60) NOT NULL UNIQUE,
    orden_visual INT NOT NULL DEFAULT 100,
    descripcion VARCHAR(150)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 4. Tabla de Aulas y Laboratorios (relacion 1:N con Edificios)
-- ----------------------------------------------------------------------------
CREATE TABLE aulas (
    id INT AUTO_INCREMENT PRIMARY KEY,
    edificio_id INT NOT NULL,
    codigo VARCHAR(20) NOT NULL UNIQUE,
    nombre VARCHAR(80) NOT NULL UNIQUE,
    tipo ENUM('Aula Teórica', 'Laboratorio', 'Aula Magna', 'Auditorio') NOT NULL DEFAULT 'Aula Teórica',
    capacidad INT NOT NULL DEFAULT 35,
    tiene_canon TINYINT(1) NOT NULL DEFAULT 1,
    tiene_clima TINYINT(1) NOT NULL DEFAULT 1,
    tiene_pantallas TINYINT(1) NOT NULL DEFAULT 0,
    tiene_mesas TINYINT(1) NOT NULL DEFAULT 0,
    tiene_mesabancos TINYINT(1) NOT NULL DEFAULT 1,
    tiene_sillas TINYINT(1) NOT NULL DEFAULT 0,
    imagen_ruta VARCHAR(255) DEFAULT NULL,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_aulas_edificio FOREIGN KEY (edificio_id) REFERENCES edificios(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 5. Tabla de Clases Oficiales del Catalogo (relacion 1:N con Aulas)
-- ----------------------------------------------------------------------------
CREATE TABLE clases_oficiales (
    id INT AUTO_INCREMENT PRIMARY KEY,
    aula_id INT NOT NULL,
    codigo_origen VARCHAR(30) DEFAULT NULL,
    materia VARCHAR(160) NOT NULL,
    docente VARCHAR(120) NOT NULL,
    nrc VARCHAR(30) DEFAULT NULL,
    carrera VARCHAR(120) DEFAULT NULL,
    dia_semana ENUM('Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado') NOT NULL,
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_clases_aula FOREIGN KEY (aula_id) REFERENCES aulas(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    INDEX idx_clases_horario (aula_id, dia_semana, hora_inicio, hora_fin)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 6. Tabla de Apartados Especiales (relacion N:1 con Aulas y Usuarios)
-- ----------------------------------------------------------------------------
CREATE TABLE apartados (
    id INT AUTO_INCREMENT PRIMARY KEY,
    aula_id INT NOT NULL,
    usuario_id INT NOT NULL,
    solicitante VARCHAR(120) NOT NULL,
    correo_solicitante VARCHAR(120) NOT NULL,
    tecnico_responsable VARCHAR(100) NOT NULL,
    fecha DATE NOT NULL,
    hora_inicio TIME NOT NULL,
    hora_fin TIME NOT NULL,
    tipo_evento ENUM('Clase Extra', 'Taller', 'Examen', 'Junta') NOT NULL DEFAULT 'Clase Extra',
    requiere_soporte_av TINYINT(1) NOT NULL DEFAULT 1,
    motivo TEXT NOT NULL,
    archivo_adjunto VARCHAR(255) DEFAULT NULL,
    estado ENUM('Confirmado', 'Cancelado') NOT NULL DEFAULT 'Confirmado',
    creado_en TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_apartados_aula FOREIGN KEY (aula_id) REFERENCES aulas(id)
        ON UPDATE CASCADE ON DELETE CASCADE,
    CONSTRAINT fk_apartados_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        ON UPDATE CASCADE ON DELETE RESTRICT,
    INDEX idx_apartados_fecha (fecha DESC, hora_inicio)
) ENGINE=InnoDB;

-- ----------------------------------------------------------------------------
-- 7. Tabla de Registro de Archivos / Catalogos Cargados al Servidor
-- ----------------------------------------------------------------------------
CREATE TABLE catalogos_subidos (
    id INT AUTO_INCREMENT PRIMARY KEY,
    usuario_id INT NOT NULL,
    nombre_archivo VARCHAR(180) NOT NULL,
    ruta_servidor VARCHAR(255) NOT NULL,
    total_registros INT NOT NULL DEFAULT 0,
    fecha_subida TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT fk_catalogos_usuario FOREIGN KEY (usuario_id) REFERENCES usuarios(id)
        ON UPDATE CASCADE ON DELETE RESTRICT
) ENGINE=InnoDB;

-- ============================================================================
-- DATOS DE PRUEBA (SEED)
-- ============================================================================

INSERT INTO roles (nombre, descripcion) VALUES
('ADMIN', 'Administrador con acceso completo a CRUD de aulas, catalogos y usuarios'),
('TECNICO', 'Tecnico audiovisual autorizado para consultar horarios y registrar apartados');

-- Nota: Los hashes corresponden a SHA2('AdminPass2026!', 256) y SHA2('TecnicoPass2026!', 256)
-- calculados en motor SQL para evitar credenciales planas en el codigo fuente Java.
INSERT INTO usuarios (rol_id, username, nombre_completo, email, password_hash) VALUES
(1, 'admin', 'Administrador Academico', 'admin.aulas@itson.edu.mx', SHA2('AdminPass2026!', 256)),
(2, 'tecnico', 'Tecnico Audiovisual', 'tecnico.av@itson.edu.mx', SHA2('TecnicoPass2026!', 256));

INSERT INTO edificios (nombre, orden_visual, descripcion) VALUES
('Edificio 100', 100, 'Aulas teoricas planta baja y alta bloque 100'),
('Edificio 200', 200, 'Aulas teoricas y laboratorio 203'),
('Edificio 300', 300, 'Aulas teoricas y laboratorio 325'),
('Edificio 400', 400, 'Aulas teoricas bloque 400'),
('Edificio 500', 500, 'Aulas teoricas bloque 500'),
('Edificio 600', 600, 'Laboratorio 600 (origen catalogo LG0811)'),
('Edificio 700', 700, 'Aulas teoricas y laboratorios bloque 700'),
('Edificio 1200', 1200, 'Edificio de aulas y laboratorios 1200'),
('CUM', 9999, 'Centro Universitario Multidisciplinario (AG-CUM)');

INSERT INTO aulas (edificio_id, codigo, nombre, tipo, capacidad, tiene_canon, tiene_clima, tiene_pantallas, tiene_mesas, tiene_mesabancos, tiene_sillas) VALUES
(1, '111', 'Aula 111', 'Aula Teórica', 40, 1, 1, 0, 0, 1, 0),
(1, '112', 'Aula 112', 'Aula Teórica', 40, 1, 1, 0, 0, 1, 0),
(1, '113', 'Aula 113', 'Aula Teórica', 40, 1, 1, 0, 0, 1, 0),
(1, '114', 'Aula 114', 'Aula Teórica', 40, 1, 1, 0, 0, 1, 0),
(2, '203', 'Laboratorio 203', 'Laboratorio', 30, 1, 1, 1, 1, 0, 1),
(3, '312', 'Aula 312', 'Aula Teórica', 42, 1, 1, 0, 0, 1, 0),
(6, '600', 'Laboratorio 600', 'Laboratorio', 32, 1, 1, 1, 1, 0, 1),
(8, '1211', 'Laboratorio 1211', 'Laboratorio', 30, 1, 1, 1, 1, 0, 1),
(8, '1215', 'Aula 1215', 'Aula Teórica', 45, 1, 1, 1, 0, 1, 0),
(8, '1217', 'Aula 1217', 'Aula Teórica', 45, 1, 1, 0, 0, 1, 0),
(9, 'CUM', 'CUM', 'Aula Teórica', 60, 1, 1, 1, 1, 0, 1);

INSERT INTO clases_oficiales (aula_id, codigo_origen, materia, docente, nrc, carrera, dia_semana, hora_inicio, hora_fin) VALUES
(9, 'LG1215', 'Desarrollo de Aplicaciones Web', 'Mtro. Jorge Norzagaray', 'NRC-1024', 'ISW', 'Lunes', '08:00:00', '10:00:00'),
(9, 'LG1215', 'Desarrollo de Aplicaciones Web', 'Mtro. Jorge Norzagaray', 'NRC-1024', 'ISW', 'Miércoles', '08:00:00', '10:00:00'),
(7, 'LG0811', 'Bases de Datos Relacionales', 'Dra. Silvia Ibarra', 'NRC-2041', 'ISW', 'Martes', '10:00:00', '12:00:00'),
(11, 'AG-CUM', 'Seminario de Ingenieria de Software', 'Dr. Ramon Morales', 'NRC-3088', 'ISW', 'Sábado', '09:00:00', '12:00:00');

INSERT INTO apartados (aula_id, usuario_id, solicitante, correo_solicitante, tecnico_responsable, fecha, hora_inicio, hora_fin, tipo_evento, requiere_soporte_av, motivo, estado) VALUES
(9, 2, 'Dra. Laura Mendoza', 'laura.mendoza@itson.edu.mx', 'Aylin Torres', '2026-12-10', '12:00:00', '13:30:00', 'Taller', 1, 'Taller practico de arquitectura web y APIs REST', 'Confirmado'),
(7, 2, 'Mtro. Carlos Peralta', 'carlos.peralta@itson.edu.mx', 'Carlos Serna', '2026-12-12', '14:00:00', '16:00:00', 'Examen', 1, 'Evaluacion final practica de laboratorio', 'Confirmado');
