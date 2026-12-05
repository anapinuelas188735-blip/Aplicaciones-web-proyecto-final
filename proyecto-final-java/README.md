# Módulo Java EE (Jakarta EE 10 + MySQL + Portal HTML/CSS/JS Puros)

Implementación completa del **Sistema de Apartado y Disponibilidad de Aulas** conforme a la arquitectura dual de la rúbrica **Proyecto Final — Aplicaciones Web**:

1. **Módulo Clásico de Administración:** Servlets (`@WebServlet`, `@MultipartConfig`), JSP, JSTL (`jakarta.tags.core`), Expression Language (EL) sin scriptlets, filtros de sesión y rol (`AuthFilter`, `AdminRoleFilter`), patrón MVC con JavaBeans y acceso a datos mediante DAO + JDBC (`PreparedStatement`).
2. **Portal Público Moderno Desacoplado:** Construido con **HTML5 semántico**, **CSS3 externo (SMACSS, variables CSS, CSS Grid, Flexbox, Mobile-First con 2 `@media`)** y **JavaScript ES6+ puro** (sin frameworks de JS ni CSS), consumiendo una **API REST propia en JSON** mediante `fetch`, `async/await` y **JWT** (`Authorization: Bearer`).

---

## Requisitos Previos

- **JDK 17** o superior
- **Apache Maven 3.8+**
- **Apache Tomcat 10.1+** (Jakarta EE 10 / Servlet 6.0)
- **MySQL 8.0+** (o MariaDB 10.6+)

---

## Instalación y Puesta en Marcha

### 1. Crear la Base de Datos y Datos de Prueba
Ejecuta el script SQL ubicado en `sql/schema_and_seed.sql`:

```bash
mysql -u root -p < sql/schema_and_seed.sql
```

Esto crea el esquema `sistema_aulas_itson` con 7 tablas relacionadas (`roles`, `usuarios`, `edificios`, `aulas`, `clases_oficiales`, `apartados`, `catalogos_subidos`), contraseñas con hash `SHA-256` y datos iniciales (incluyendo día **Sábado** y el aula **`CUM`**).

**Usuarios de prueba generados en el seed SQL:**
- **Administrador (`ADMIN`):** usuario `admin` / contraseña `AdminPass2026!`
- **Técnico Audiovisual (`TECNICO`):** usuario `tecnico` / contraseña `TecnicoPass2026!`

> También puedes crear nuevas cuentas de rol `TECNICO` directamente desde `/registro`.

---

### 2. Configurar Conexión Externa (Sin Credenciales en el Código)

Tienes dos opciones recomendadas:

**Opción A — Recurso JNDI en Tomcat (`META-INF/context.xml`):**
1. Copia el conector `mysql-connector-j-8.4.0.jar` a `$CATALINA_HOME/lib/` si usas el pool JNDI global de Tomcat.
2. Ajusta las credenciales en `src/main/webapp/META-INF/context.xml` o en tu `$CATALINA_HOME/conf/context.xml`.

**Opción B — Archivo externo `db.properties` o variables de entorno:**
1. Copia la plantilla:
   ```bash
   cp src/main/resources/db.properties.example src/main/resources/db.properties
   ```
2. Edita `src/main/resources/db.properties` con tu `db.url`, `db.user`, `db.password` y `jwt.secret` (el archivo `db.properties` está ignorado en `.gitignore`).
3. O define las variables de entorno `DB_URL`, `DB_USER`, `DB_PASSWORD` y `JWT_SECRET`.

---

### 3. Compilar el Archivo WAR con Maven

Desde la carpeta `proyecto-final-java/`:

```bash
mvn clean package
```

Esto generará el archivo desplegable `target/apartado-aulas.war`.

---

### 4. Desplegar en Apache Tomcat 10.1+

1. Copia `target/apartado-aulas.war` dentro de `$CATALINA_HOME/webapps/`.
2. Inicia Tomcat (`startup.sh` o `startup.bat`).
3. Accede desde el navegador:
   - **Portal Público Moderno (HTML/CSS/JS + API REST + JWT):**
     `http://localhost:8080/apartado-aulas/portal/index.html`
   - **Módulo Clásico de Administración (Login JSP/Servlets):**
     `http://localhost:8080/apartado-aulas/login`
   - **Registro de Usuarios:**
     `http://localhost:8080/apartado-aulas/registro`

---

## Estructura del Proyecto Java EE

```text
proyecto-final-java/
├── pom.xml
├── sql/
│   └── schema_and_seed.sql
└── src/main/
    ├── resources/
    │   └── db.properties.example
    ├── java/com/itson/aulas/
    │   ├── api/            # Servlets REST JSON (Auth, Edificios, Aulas, Horarios, Apartados)
    │   ├── controller/     # Servlets MVC (Auth, Dashboard, Aulas, Clases + @MultipartConfig)
    │   ├── dao/            # ConexionDB + DAOs con PreparedStatement
    │   ├── filter/         # AuthFilter, AdminRoleFilter, JwtAuthFilter
    │   ├── model/          # JavaBeans (Usuario, Edificio, Aula, ClaseOficial, Apartado)
    │   └── util/           # PasswordUtil (SHA-256) y JwtUtil (HMAC-SHA256)
    └── webapp/
        ├── META-INF/context.xml
        ├── WEB-INF/
        │   ├── web.xml
        │   └── views/
        │       ├── admin/  # login.jsp, registro.jsp, dashboard.jsp, aulas.jsp, clases.jsp
        │       ├── errors/ # 403.jsp, 404.jsp, 500.jsp
        │       └── jspf/   # header.jspf, footer.jspf
        └── portal/         # Frontend desacoplado en HTML5, CSS3 SMACSS y JS ES6+ puro
```
