# Documentación Técnica y Arquitectura

Este documento describe la arquitectura de software, el flujo de datos, los modelos de dominio y los algoritmos principales del **Sistema de Apartado y Disponibilidad de Aulas**.

---

## 1. Arquitectura General

La aplicación sigue una arquitectura **SPA (Single Page Application)** modular centrada en React + TypeScript:

```text
+-------------------------------------------------------------------+
|                           App.tsx                                 |
|  - Estado centralizado (classrooms, officialClasses,              |
|    reservations, catalogMetadata, technicians, auth/admin)        |
|  - Sincronización automática con localStorage / sessionStorage    |
+-------------------------------------------------------------------+
        |                       |                       |
        v                       v                       v
+---------------+      +----------------+      +--------------------+
|  Vistas SPA   |      |    Modales     |      |   Capa Utilidades  |
| - HomeOverview|      | - ExcelUpload  |      | - excelParser.ts   |
| - Search      |      | - ClassroomMgr |      | - catalogDiff.ts   |
| - Reservation |      | - Reservations |      | - scheduleUtils.ts |
| - Grid        |      | - PdfExport    |      | - pdfExport.ts     |
+---------------+      | - AdminAccess  |      +--------------------+
                       +----------------+
```

### Persistencia Local (`Web Storage`)

| Clave | Storage | Propósito |
| :--- | :--- | :--- |
| `classrooms_list_v2` | `localStorage` | Catálogo editable de aulas teóricas y laboratorios |
| `official_classes_catalog_v6` | `localStorage` | Clases oficiales importadas del catálogo Excel vigente |
| `previous_official_classes_catalog` | `localStorage` | Respaldo del catálogo anterior previo a una actualización |
| `classroom_reservations_data` | `localStorage` | Historial de apartados registrados |
| `catalog_metadata_info` | `localStorage` | Nombre de archivo, fecha y conteo de la última carga |
| `audiovisual_technicians_v1` | `localStorage` | Lista de técnicos audiovisuales disponibles |
| `app_auth_session` | `sessionStorage` | Estado de sesión iniciada del técnico |
| `app_admin_session` | `sessionStorage` | Estado de privilegios de administrador activos |

---

## 2. Modelos de Datos (`src/types/index.ts`)

### `ClassroomInfo`
Describe cada aula física o laboratorio:
- Identificación: `id`, `code`, `name`, `building`, `type` (`Aula Teórica`, `Laboratorio`, etc.).
- Capacidad y equipamiento: `capacity`, `hasProjector`, `hasAirConditioning`, `hasScreens`, `hasTables`, `hasDeskChairs`, `hasChairs`.

### `OfficialClass`
Representa un bloque semanal recurrente importado desde Excel:
- `classroom`, `day` (`Lunes` a `Sábado`), `startTime`, `endTime`, `subject`, `teacher`, `nrc`, `career`, `rawRoomId`.

### `ClassroomReservation`
Representa un apartado específico por fecha y hora:
- `applicant`, `classroom`, `startDateTime`, `endDateTime`, `technician`, `reason`, `status` (`Confirmado` | `Cancelado`), `createdAt`.

---

## 3. Módulos y Algoritmos Principales

### 3.1. Procesamiento de Catálogo Excel (`src/utils/excelParser.ts`)
1. **Lectura multi-hoja:** Utiliza `XLSX.read` y recalcula rangos `!ref` en caso de archivos generados por sistemas escolares con metadatos incompletos.
2. **Detección heurística de encabezados:** Normaliza cadenas removiendo acentos y símbolos (`cleanKey`) para ubicar columnas equivalentes (`ID Instal`, `Nombre clase`, `Docente`, `Hr Ini Cls`, `Hr Fin Cls`, `Lun`, `Mart`, `Miérc`, `Jue`, `Vier`, `Sáb`, o columna combinada `Días`).
3. **Reglas de clasificación de espacios (`extractAndClassifyRoom`):**
   - Ignora sesiones virtuales/remotas y excluye explícitamente laboratorios `LG0201` / `LG0202` (`isExcludedLab201or202`).
   - Remapea códigos `LG0811` / `811` a `Laboratorio 600`.
   - Mapea variantes `AG-CUM`, `AGCUM` y `CUM` hacia el espacio `CUM`.
4. **Normalización horaria:** Convierte valores seriales de Excel, formato 24h o 12h AM/PM a cadena estándar `HH:mm` interna para cálculos exactos.

### 3.2. Utilidades Horarias y Ordenamiento (`src/utils/scheduleUtils.ts`)
- **`generateTimeSlots()`:** Construye las 27 franjas de 30 minutos desde las `07:00` hasta las `20:00` con etiquetas en formato de 12 horas.
- **`mergeAndDeduplicateClasses()`:** Elimina duplicados exactos y fusiona bloques contiguos de una misma clase en el mismo día y aula.
- **`sortClassroomsNaturally()`:** Ordena espacios numéricamente (`111, 112, 113, 114...`) colocando códigos alfabéticos (`CUM`) de forma ordenada.
- **`isSlotOccupiedByClass()` / `isSlotOccupiedByReservation()`:** Evalúan intersección de intervalos `[inicio, fin)` en minutos desde medianoche.

### 3.3. Comparativa entre Catálogos (`src/utils/catalogDiff.ts`)
`compareCatalogClasses(oldClasses, newClasses)` genera huellas únicas (`subject|teacher|classroom|day|start|end`) para detectar:
- **Bajas:** Clases presentes en el catálogo activo que desaparecen en el nuevo archivo.
- **Altas:** Clases nuevas presentes en el Excel entrante que no existían en el anterior.
- **Reubicaciones:** Detección mediante huella sin aula para indicar si la materia solo cambió de salón.

### 3.4. Exportación PDF por Edificio (`src/utils/pdfExport.ts`)
`exportClassroomsToPdf()` genera documentos en tamaño Carta apaisado (*Landscape*) usando `jsPDF` y `jspdf-autotable`:
- Filtra y ordena naturalmente las aulas del edificio seleccionado.
- Renderiza una página por aula con barra institucional, tarjeta de capacidad/equipamiento y cuadrícula semanal completa (con soporte opcional para sábado y apartados).
