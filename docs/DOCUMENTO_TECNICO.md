# Documento Técnico — Sistema de Apartado y Disponibilidad de Aulas

**Curso:** Aplicaciones Web  
**Proyecto Final:** Sistema de Apartado y Disponibilidad de Aulas (Módulo Clásico Jakarta EE + Portal Público Desacoplado HTML5/CSS3/JS + MySQL)

---

## 1. Descripción del Tema, Problemática y Roles

### Problemática que Resuelve
En las áreas de apoyo audiovisual y coordinación académica universitaria, la asignación de aulas teóricas y laboratorios suele depender de hojas de cálculo aisladas. Esto dificulta saber en tiempo real qué espacios están libres por edificio y horario (de lunes a sábado), provoca traslapes entre clases oficiales y apartados extraordinarios (talleres, exámenes, juntas o reposiciones) y complica la actualización del catálogo semestral.

### Solución Implementada
Una aplicación web integral con **dos interfaces conectadas a una misma base de datos relacional (MySQL)**:
1. **Panel de Administración (Enfoque Clásico):** Desarrollado con Servlets, JSP, JSTL, Expression Language (EL), filtros de seguridad y patrón MVC + DAO. Permite administrar el catálogo completo de aulas/laboratorios, gestionar clases oficiales e importar archivos `.csv`/`.xlsx` al servidor aplicando reglas institucionales (`LG0811` → `600`, `AG-CUM` → `CUM`, exclusión de `LG0201`/`LG0202`).
2. **Portal Público (Enfoque Moderno Desacoplado):** Construido exclusivamente con HTML5 semántico, CSS3 puro (SMACSS, Grid y Flexbox, Mobile-First) y JavaScript ES6+ puro. Consume una API REST propia en JSON mediante `fetch`, `async/await` y protección con tokens JWT (`Authorization: Bearer`).

### Roles de Usuario
- **`ADMIN` (Administrador):** Acceso completo al panel clásico (`/admin/*`) para crear, editar y eliminar aulas, administrar clases oficiales, subir catálogos de archivos al servidor y consultar métricas.
- **`TECNICO` (Técnico Audiovisual):** Acceso para registro, consulta interactiva de disponibilidad por edificio/horario (lunes a sábado) y creación/cancelación de apartados protegidos mediante JWT en el portal público.

---

## 2. Diagrama de Arquitectura del Sistema

```mermaid
flowchart TB
    subgraph Clientes["Dos Clientes sobre un Mismo Backend"]
        AdminBrowser["Navegador — Panel de Administración\n(Rol ADMIN)"]
        PublicBrowser["Navegador — Portal Público\n(HTML5 + CSS3 + JS ES6+ Puros)"]
    end

    subgraph Tomcat["Servidor de Aplicación — Apache Tomcat 10.1+ (Jakarta EE 10)"]
        subgraph Clasico["Enfoque Clásico (MVC)"]
            AuthF["AuthFilter & AdminRoleFilter\n(/admin/* — Sesión y Rol)"]
            ServletsMVC["Servlets Controladores\n(AuthServlet, AdminDashboardServlet,\nAulaAdminServlet, ClaseAdminServlet)"]
            JSP["Vistas JSP + JSTL + EL + JSPF\n(sin scriptlets) y Páginas 403/404/500"]
        end

        subgraph Moderno["Enfoque Moderno (Desacoplado)"]
            JwtF["JwtAuthFilter\n(/api/apartados/* — Header Bearer)"]
            ApiRest["API REST Servlets (JSON)\n(/api/auth/login, /api/edificios,\n/api/aulas, /api/horarios, /api/apartados)"]
        end

        DAO["Capa Compartida: DAO + JavaBeans + Utilidades\n(ConexionDB JNDI/Properties, PasswordUtil SHA-256, JwtUtil)"]
    end

    DB[("Base de Datos Relacional MySQL\nsistema_aulas_itson")]

    AdminBrowser -- "HTTP GET/POST + Form/Multipart" --> AuthF
    AuthF --> ServletsMVC
    ServletsMVC --> JSP
    ServletsMVC --> DAO

    PublicBrowser -- "fetch + JSON + JWT (Bearer)" --> JwtF
    PublicBrowser -- "fetch GET (Público)" --> ApiRest
    JwtF --> ApiRest
    ApiRest --> DAO

    DAO -- "JDBC + PreparedStatement" --> DB
```

---

## 3. Modelo Entidad-Relación (Base de Datos MySQL)

Script fuente: `proyecto-final-java/sql/schema_and_seed.sql`

```mermaid
erDiagram
    ROLES ||--o{ USUARIOS : "asigna"
    EDIFICIOS ||--o{ AULAS : "agrupa"
    AULAS ||--o{ CLASES_OFICIALES : "contiene"
    AULAS ||--o{ APARTADOS : "reserva"
    USUARIOS ||--o{ APARTADOS : "registra"
    USUARIOS ||--o{ CATALOGOS_SUBIDOS : "sube"

    ROLES {
        int id PK
        varchar nombre UK "ADMIN | TECNICO"
        varchar descripcion
    }

    USUARIOS {
        int id PK
        int rol_id FK
        varchar username UK
        varchar nombre_completo
        varchar email UK
        char password_hash "SHA-256 (64 chars)"
        tinyint activo
    }

    EDIFICIOS {
        int id PK
        varchar nombre UK "Edificio 100..1200, CUM"
        int orden_visual
        varchar descripcion
    }

    AULAS {
        int id PK
        int edificio_id FK
        varchar codigo UK "111, 600, CUM..."
        varchar nombre UK
        enum tipo
        int capacidad
        tinyint tiene_canon
        tinyint tiene_clima
        tinyint tiene_pantallas
        tinyint tiene_mesas
        tinyint tiene_mesabancos
        tinyint tiene_sillas
    }

    CLASES_OFICIALES {
        int id PK
        int aula_id FK
        varchar codigo_origen "LG0811, AG-CUM..."
        varchar materia
        varchar docente
        varchar nrc
        varchar carrera
        enum dia_semana "Lunes a Sábado"
        time hora_inicio
        time hora_fin
    }

    APARTADOS {
        int id PK
        int aula_id FK
        int usuario_id FK
        varchar solicitante
        varchar correo_solicitante
        varchar tecnico_responsable
        date fecha
        time hora_inicio
        time hora_fin
        enum tipo_evento
        tinyint requiere_soporte_av
        text motivo
        varchar archivo_adjunto
        enum estado "Confirmado | Cancelado"
    }

    CATALOGOS_SUBIDOS {
        int id PK
        int usuario_id FK
        varchar nombre_archivo
        varchar ruta_servidor
        int total_registros
        timestamp fecha_subida
    }
```

### Relaciones Clave Visibles en Interfaz
- **`Edificios` (1) ↔ `Aulas` (N):** Subtítulos por edificio (`Edificio 100`, `Edificio 200`, ..., `CUM`) tanto en el directorio del portal como en el filtro de administración.
- **`Aulas` (1) ↔ `Clases Oficiales` (N) y `Apartados` (N):** Cuadrícula semanal unificada de lunes a sábado por aula seleccionada y listado de apartados ordenados del más actual por fecha.

---

## 4. Tabla de Endpoints de la API REST

| Método | Ruta | Descripción | Autenticación | Códigos de Respuesta |
| :--- | :--- | :--- | :--- | :--- |
| `POST` | `/api/auth/login` | Valida credenciales (`username`, `password`) contra hash SHA-256 y emite token JWT HMAC-SHA256 | Pública | `200`, `400`, `401`, `500` |
| `GET` | `/api/edificios` | Lista todos los edificios ordenados visualmente | Pública | `200`, `500` |
| `GET` | `/api/aulas` | Consulta aulas ordenadas naturalmente; soporta QueryString `?edificioId=&tipo=&capacidadMin=&q=` | Pública | `200`, `400`, `500` |
| `GET` | `/api/aulas/{id}` | Obtiene el detalle de un aula específica por su ID | Pública | `200`, `400`, `404`, `500` |
| `GET` | `/api/horarios?aulaId={id}` | Devuelve clases oficiales (Lunes a Sábado) y apartados de un aula | Pública | `200`, `400`, `404`, `500` |
| `GET` | `/api/apartados` | Lista apartados registrados (filtrable por `?aulaId=`), ordenados de fecha más actual a más antigua | **JWT (`Bearer`)** | `200`, `400`, `401`, `500` |
| `POST` | `/api/apartados` | Crea un nuevo apartado en BD verificando conflictos contra clases oficiales y otros apartados | **JWT (`Bearer`)** | `201`, `400`, `401`, `409`, `500` |
| `PUT` | `/api/apartados/{id}` | Actualiza motivo o estado (`Confirmado`/`Cancelado`) de un apartado existente | **JWT (`Bearer`)** | `200`, `400`, `401`, `404`, `500` |
| `DELETE` | `/api/apartados/{id}` | Elimina un apartado existente y libera el horario en BD | **JWT (`Bearer`)** | `200`, `400`, `401`, `404`, `500` |

---

## 5. Matriz de Cumplimiento de Requisitos (Lista de Cotejo)

Todos los requisitos técnicos obligatorios de las Unidades I a IV se cumplen dentro de `proyecto-final-java/`:

### Unidad I — Web, HTTP y Servidor (10%)

| Estado | Requisito Verificable | Archivo / Pantalla Donde se Cumple |
| :---: | :--- | :--- |
| [x] | Servidor de aplicación configurado sirviendo recursos estáticos y dinámicos | `proyecto-final-java/pom.xml`, `src/main/webapp/WEB-INF/web.xml`, `portal/img/logo-aulas.svg`, `portal/css/styles.css`, `portal/js/*.js` |
| [x] | Uso correcto de verbos HTTP (`GET`, `POST`, `PUT`, `DELETE`) | `ApiApartadosServlet.java` (`doGet`, `doPost`, `doPut`, `doDelete`), `ApiAulasServlet.java`, `ApiHorariosServlet.java`, `AulaAdminServlet.java` |
| [x] | Respuestas con códigos de estado adecuados (`200`, `201`, `400`, `401`, `403`, `404`, `500`) | `ApiApartadosServlet.java` (`200/201/400/404/409/500`), `ApiAuthServlet.java` (`200/400/401`), `JwtAuthFilter.java` (`401`), `AdminRoleFilter.java` (`403`) |
| [x] | Lectura de parámetros, QueryString, headers y body en Servlets | `ApiAulasServlet.java` (`getParameter`, `getPathInfo`), `JwtAuthFilter.java` (`getHeader("Authorization")`), `ApiApartadosServlet.java` (`getReader()` JSON) |
| [x] | Páginas de error personalizadas para `404`, `403` y `500` | `web.xml` (`<error-page>`) + `WEB-INF/views/errors/403.jsp`, `404.jsp`, `500.jsp` |

### Unidad II — HTML y CSS Puros (30%)

| Estado | Requisito Verificable | Archivo / Pantalla Donde se Cumple |
| :---: | :--- | :--- |
| [x] | HTML semántico (`header`, `nav`, `main`, `section`, `article`, `footer`) con etiquetas `meta` completas y enfoque inclusivo (`alt`, `label`, `aria-*`, contraste) | `portal/index.html` y `WEB-INF/views/jspf/header.jspf` / `footer.jspf` |
| [x] | Formulario con todos los tipos solicitados (`text`, `email`, `date`, `file`, `checkbox`, `radio`, `select`, `textarea`) | `portal/index.html` (`#reservation-form`: líneas 132–217) |
| [x] | Validaciones HTML (`required`, `pattern`, `min`, `max`, `minlength`) y manejo de eventos | `portal/index.html` (`#reservation-form`) + `portal/js/app.js` (`submit` con `event.preventDefault()`) |
| [x] | Tabla de datos bien estructurada (`thead`, `tbody`) | `portal/index.html` (`#tabla-horario`), `dashboard.jsp`, `aulas.jsp`, `clases.jsp` |
| [x] | Hoja de estilos externa (SMACSS + variables) con selectores de clase, id, elemento, atributo, jerarquía, pseudoclases y pseudoelementos | `portal/css/styles.css` (Base, Layout, Module, State; `:root`, `#portal-header`, `input[required]`, `nav ul.nav-list li a`, `:hover`, `:focus`, `:nth-child`, `::after`, `::placeholder`) |
| [x] | Diseño responsivo *mobile-first* con al menos 2 puntos de quiebre (`@media`) | `portal/css/styles.css` (`@media (min-width: 768px)` y `@media (min-width: 1024px)`) |
| [x] | CSS Grid para estructura general y Flexbox para componentes | `portal/css/styles.css` (`.page-main`, `.grid-aulas`, `.grid-form` en Grid; `.header-inner`, `nav ul.nav-list`, `.section-head`, `.radio-row` en Flexbox) |

### Unidad III — Enfoque Clásico (20%)

| Estado | Requisito Verificable | Archivo / Pantalla Donde se Cumple |
| :---: | :--- | :--- |
| [x] | Módulo de administración con CRUD completo de al menos 2 entidades (DAO) | Entidad 1: `AulaAdminServlet.java` + `AulaDAO.java` + `aulas.jsp`; Entidad 2: `ClaseAdminServlet.java` + `ClaseOficialDAO.java` + `clases.jsp` |
| [x] | Uso de JavaBeans como modelo y Servlets como controladores (MVC) con JSTL y EL sin scriptlets | `model/*.java`, `controller/*.java` y vistas `WEB-INF/views/admin/*.jsp` |
| [x] | Uso de objetos implícitos, en especial `session` y `request` | `header.jspf` (`sessionScope`, `pageContext.request`), `aulas.jsp` (`param`), `login.jsp` (`param`) |
| [x] | Carga de archivos al servidor y visualización | `ClaseAdminServlet.java` (`@MultipartConfig`, `req.getPart("archivoCatalogo")`) + tabla de archivos subidos en `clases.jsp` |
| [x] | Filtros de autenticación (sesión) y autorización (rol) | `AuthFilter.java` y `AdminRoleFilter.java` mapeados a `/admin/*` |
| [x] | Conexión externa a BD mediante DAO y contraseñas con hash (sin texto plano ni credenciales en código) | `ConexionDB.java`, `context.xml`, `db.properties.example`, `PasswordUtil.java` (SHA-256) y `schema_and_seed.sql` (`SHA2(..., 256)`) |

### Unidad IV — Enfoque Moderno Desacoplado (40%)

| Estado | Requisito Verificable | Archivo / Pantalla Donde se Cumple |
| :---: | :--- | :--- |
| [x] | API REST propia con al menos 6 endpoints JSON | `ApiAuthServlet`, `ApiEdificiosServlet`, `ApiAulasServlet`, `ApiHorariosServlet`, `ApiApartadosServlet` (9 rutas/operaciones en total) |
| [x] | Portal puro que consume la API con `fetch`, `async/await`, `try/catch` y mensajes de carga | `portal/js/api.js` y `portal/js/app.js` (`#loading-aulas`, `mostrarFeedback`) |
| [x] | JavaScript moderno (`let`/`const`, funciones flecha, clases, desestructuración de objetos/arreglos) | `portal/js/app.js` (`class PortalAulasApp`, desestructuración en respuestas y bucles) y `portal/js/api.js` |
| [x] | Manipulación del DOM (selección, creación/eliminación de nodos, listeners y objeto `event`) | `portal/js/app.js` (`createElement`, `appendChild`, `remove`, `addEventListener`, `event.preventDefault()`, `event.target`) |
| [x] | Uso de al menos 3 objetos del BOM | `portal/js/app.js` (`window.location`, `window.screen`, `window.navigator`) y `portal/js/api.js` (`window.localStorage`) |
| [x] | Autenticación JWT (login que emite token + filtro que valida header `Authorization: Bearer`) | `ApiAuthServlet.java` + `JwtUtil.java` + `JwtAuthFilter.java` + `api.js` |
| [x] | Funcionalidad interactiva sin recargar la página | `portal/js/app.js` (`#search-form` búsqueda/filtros por edificio, selector de horario semanal, creación/cancelación de apartados) |

### Requisitos Funcionales Mínimos (Generales)

| Estado | Requisito Funcional | Archivo / Pantalla Donde se Cumple |
| :---: | :--- | :--- |
| [x] | Registro e inicio de sesión de usuarios con al menos 2 roles (`ADMIN`, `TECNICO`) | `/registro` (`registro.jsp`), `/login` (`login.jsp`), `AuthServlet.java`, `UsuarioDAO.java` y `/api/auth/login` |
| [x] | CRUD completo de al menos 2 entidades desde administración | `/admin/aulas` y `/admin/clases` |
| [x] | Relación `1:N` / `N:M` visible en interfaz | Edificios → Aulas con subtítulos agrupados; Aula → Horario semanal consolidado (clases + apartados) |
| [x] | Carga y visualización de archivos | Subida de catálogos `.csv`/`.xlsx` en `/admin/clases` y visualización en tabla de historial |
| [x] | Consulta pública con filtros sin recarga de página | Buscador en `#sec-buscador` de `portal/index.html` |
| [x] | Operación del usuario final desde el portal guardada en BD | Formulario `#reservation-form` en `portal/index.html` → `POST /api/apartados` → tabla `apartados` |
| [x] | Mensajes claros de éxito y error en ambos módulos | `flashSuccess`/`flashError` en `header.jspf` y alertas dinámicas en `portal/js/app.js` |
