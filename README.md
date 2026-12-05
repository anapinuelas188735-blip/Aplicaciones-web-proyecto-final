# Sistema de Apartado y Disponibilidad de Aulas

Repositorio del **Proyecto Final — Aplicaciones Web** integrado por dos entregas complementarias dentro de la misma solución:

1. **`proyecto-final-java/` (Entrega Oficial Rúbrica Jakarta EE + MySQL + HTML/CSS/JS Puros):** Implementación completa con **Apache Tomcat 10.1+**, **Servlets**, **JSP/JSTL/EL** sin scriptlets, filtros de sesión/rol, **DAO + JDBC**, base de datos **MySQL** (`sql/schema_and_seed.sql`), **API REST JSON con JWT** y **Portal Público en HTML5, CSS3 (SMACSS, Grid, Flexbox) y JavaScript ES6+ puros**. Ver guía en [`proyecto-final-java/README.md`](proyecto-final-java/README.md).
2. **Raíz `src/` (Vista Previa Interactiva Web SPA):** Prototipo interactivo ejecutado en vivo con **React**, **TypeScript**, **Vite**, **Tailwind CSS**, procesamiento local de Excel (`xlsx`) y exportación PDF por edificio (`jsPDF`).

---

## Tabla de Contenidos

- [Versión Java EE + MySQL + Portal Puro (`proyecto-final-java/`)](proyecto-final-java/README.md)
- [Documento Técnico y Matriz de Cotejo (`docs/DOCUMENTO_TECNICO.md`)](docs/DOCUMENTO_TECNICO.md)
- [Descripción General (App SPA)](#descripción-general)
- [Funcionalidades Principales](#funcionalidades-principales)
- [Stack Tecnológico](#stack-tecnológico)
- [Estructura del Proyecto](#estructura-del-proyecto)
- [Requisitos e Instalación](#requisitos-e-instalación)
- [Scripts Disponibles](#scripts-disponibles)
- [Acceso y Roles del Sistema](#acceso-y-roles-del-sistema)
- [Reglas de Negocio Implementadas](#reglas-de-negocio-implementadas)
- [Documentación Adicional](#documentación-adicional)
- [Cómo Subir a GitHub](#cómo-subir-a-github)

---

## Descripción General

El sistema permite a los técnicos audiovisuales y administradores académicos consultar en tiempo real qué espacios físicos se encuentran libres u ocupados en franjas de **30 minutos** (formato de 12 horas, desde las `07:00 a. m.` hasta las `08:00 p. m.`, de **lunes a sábado**).

Cruza automáticamente dos fuentes de ocupación:
1. **Catálogo Oficial de Clases** (importado desde archivos `.xlsx`, `.xls` o `.csv`).
2. **Apartados Especiales** registrados manualmente por los técnicos audiovisuales.

Toda la información operativa se persiste localmente en el navegador mediante `localStorage` y `sessionStorage`, sin requerir servidor de base de datos externo para su ejecución.

---

## Funcionalidades Principales

- **Inicio de Sesión y Control de Roles:**
  - Acceso estándar para **Técnico Audiovisual**.
  - Modo **Administrador** desbloqueable mediante clave maestra para gestión de catálogo Excel, alta/edición/baja de aulas y administración de técnicos.
- **Panel Principal y Directorio por Edificios:**
  - Resumen de aulas teóricas, laboratorios, apartados activos y clases oficiales cargadas.
  - Directorio organizado por subtítulos de edificio (`Edificio 100`, `Edificio 200`, ..., `CUM`) y ordenado numéricamente (`111, 112, 113, 114...`).
- **Buscador de Aulas Disponibles por Día y Horario:**
  - Filtros por día (lunes a sábado), hora de inicio/fin en intervalos de 30 minutos (`:00` y `:30`), tipo de espacio y capacidad mínima.
  - Resultados agrupados por edificio mostrando aulas libres (con ficha de equipamiento) y ocupadas (con motivo, docente y horario).
- **Cuadrícula Semanal de Disponibilidad (Calendario):**
  - Vista unificada por aula con bloques combinados (`rowSpan`) para clases oficiales y apartados.
  - Apartados ordenados cronológicamente del más actual por fecha al más antiguo, tanto dentro del calendario como en la lista de reservas.
  - Filtro rápido por profesor o materia, exportación individual a Excel (`.xlsx`) y clic directo sobre celdas libres para prellenar un apartado.
- **Formulario de Apartado de Aulas:**
  - Validación automática contra clases oficiales y otros apartados en el mismo horario.
  - Selección de técnico audiovisual responsable y sugerencia de aulas alternativas si hay conflicto.
- **Gestión de Aulas y Laboratorios (CRUD):**
  - Alta, edición y eliminación de espacios con atributos detallados: capacidad, clima, cañón/proyector, pantallas, mesas, mesa-bancos y sillas.
  - Ordenamiento numérico natural automático al crear nuevas aulas.
- **Carga y Comparativa de Catálogo Excel:**
  - Procesamiento inteligente de hojas de cálculo con detección flexible de encabezados.
  - Comparativa automática en tiempo real contra el catálogo activo para identificar **bajas** (clases retiradas), **altas** (nuevas materias programadas) y **reubicaciones de aula**, detallando materia, docente y aula.
- **Exportación a PDF por Edificio:**
  - Generación de reportes institucionales en formato horizontal (*Landscape*) con una hoja por cada aula del edificio seleccionado (o todos los edificios), incluyendo equipamiento, día sábado y apartados opcionales.

---

## Stack Tecnológico

| Tecnología | Uso en el proyecto |
| :--- | :--- |
| **React 19** | Biblioteca de interfaz de usuario basada en componentes funcionales y hooks |
| **TypeScript** | Tipado estático estricto en modelos, utilidades y componentes |
| **Vite 8** | Empaquetador y servidor de desarrollo rápido |
| **Tailwind CSS v4** | Sistema de utilidades CSS para diseño responsivo |
| **Lucide React** | Iconografía vectorial consistente |
| **SheetJS (`xlsx`)** | Lectura, análisis y exportación de archivos Excel |
| **jsPDF & jspdf-autotable** | Generación de documentos PDF tabulares por edificio |

---

## Estructura del Proyecto

```text
├── docs/
│   ├── ARQUITECTURA.md          # Documentación técnica y flujos de datos
│   └── MANUAL_USUARIO.md        # Guía paso a paso de uso del sistema
├── public/                      # Recursos estáticos públicos
├── src/
│   ├── components/
│   │   ├── AdminAccessModal.tsx         # Control de acceso administrador y técnicos
│   │   ├── AvailabilityGrid.tsx         # Cuadrícula semanal (Lunes a Sábado)
│   │   ├── CamouflagedAdminButton.tsx   # Acceso discreto a herramientas admin
│   │   ├── ClassroomManagerModal.tsx    # CRUD de aulas y equipamiento
│   │   ├── ClassroomSearch.tsx          # Buscador por horario agrupado por edificio
│   │   ├── ExcelUploadModal.tsx         # Importador Excel y comparativa altas/bajas
│   │   ├── HomeOverview.tsx             # Panel de inicio y directorio de espacios
│   │   ├── LoginScreen.tsx              # Pantalla de autenticación inicial
│   │   ├── Navbar.tsx                   # Barra de navegación principal
│   │   ├── PdfExportModal.tsx           # Modal de exportación PDF por edificio
│   │   ├── ReservationForm.tsx          # Formulario de apartado con validación
│   │   └── ReservationsListModal.tsx    # Listado histórico de apartados
│   ├── data/
│   │   └── mockData.ts                  # Catálogo base de aulas, clases y apartados iniciales
│   ├── types/
│   │   └── index.ts                     # Interfaces y tipos TypeScript del dominio
│   ├── utils/
│   │   ├── catalogDiff.ts               # Algoritmo de comparación entre catálogos
│   │   ├── excelParser.ts               # Parser de Excel y reglas institucionales
│   │   ├── pdfExport.ts                 # Generador de horarios en PDF por edificio
│   │   └── scheduleUtils.ts             # Utilidades de horarios, traslapes y ordenamiento
│   ├── App.tsx                  # Componente raíz, estado global y persistencia
│   ├── index.css                # Configuración global de Tailwind CSS
│   └── main.tsx                 # Punto de entrada de React
├── .env.example                 # Variables de entorno de ejemplo
├── .gitignore                   # Exclusiones de control de versiones
├── index.html                   # Documento HTML base
├── package.json                 # Dependencias y scripts npm
├── tsconfig.json                # Configuración del compilador TypeScript
└── vite.config.ts               # Configuración de Vite
```

---

## Requisitos e Instalación

- **Node.js** `>= 18.x`
- **npm** `>= 9.x` (o `bun`)

1. Clona el repositorio o descarga el código fuente:
   ```bash
   git clone https://github.com/TU_USUARIO/sistema-apartado-aulas.git
   cd sistema-apartado-aulas
   ```

2. Instala las dependencias:
   ```bash
   npm install
   ```

3. Inicia el servidor de desarrollo:
   ```bash
   npm run dev
   ```
   La aplicación quedará disponible en `http://localhost:3000`.

---

## Scripts Disponibles

| Comando | Descripción |
| :--- | :--- |
| `npm run dev` | Inicia el servidor de desarrollo Vite en el puerto `3000` |
| `npm run build` | Compila y optimiza la aplicación para producción en la carpeta `dist/` |
| `npm run preview` | Sirve localmente la compilación generada en `dist/` |
| `npm run lint` | Ejecuta la verificación de tipos con TypeScript (`tsc --noEmit`) |

---

## Acceso y Roles del Sistema

Para facilitar la evaluación del proyecto, el sistema cuenta con las siguientes credenciales de acceso configuradas en el cliente:

- **Acceso General (Técnico Audiovisual):**
  - **Usuario:** `TecnicoAudiovisual`
  - **Contraseña:** `Ravlab2026`
- **Modo Administrador** *(botón discreto en la esquina inferior derecha)*:
  - **Clave de Administrador:** `Otorrinolaringologo2026`
  - **Permisos adicionales:** Gestión de aulas y laboratorios, actualización del catálogo Excel y alta/baja de técnicos audiovisuales.

---

## Reglas de Negocio Implementadas

- **Mapeos y exclusiones institucionales:**
  - Los registros provenientes de `LG0811` (o variantes `811`) se mapean automáticamente al **Laboratorio 600**.
  - Los registros de `AG-CUM` / `AGCUM` / `CUM` se normalizan y asignan al espacio **`CUM`**.
  - Las clases de los laboratorios excluidos `LG0201` / `LG0202` se filtran automáticamente para evitar interferencias con las aulas teóricas `201` y `202`.
- **Deduplicación inteligente:** Al importar un catálogo Excel, los bloques repetidos o adyacentes de una misma materia, docente, aula y día se fusionan automáticamente.
- **Formato de tiempo unificado:** Todas las búsquedas y apartados operan en formato de **12 horas** con intervalos exactos de `:00` y `:30`.

---

## Documentación Adicional

- [Arquitectura Técnica (`docs/ARQUITECTURA.md`)](docs/ARQUITECTURA.md)
- [Manual de Usuario (`docs/MANUAL_USUARIO.md`)](docs/MANUAL_USUARIO.md)

---

## Cómo Subir a GitHub

Si acabas de descargar el proyecto y deseas publicarlo en tu repositorio de GitHub:

```bash
git init
git add .
git commit -m "Proyecto final: Sistema de Apartado y Disponibilidad de Aulas"
git branch -M main
git remote add origin https://github.com/TU_USUARIO/TU_REPOSITORIO.git
git push -u origin main
```
