# Manual de Usuario

Guía práctica de operación para técnicos audiovisuales y administradores del **Sistema de Apartado y Disponibilidad de Aulas**.

---

## 1. Inicio de Sesión

Al abrir la aplicación se solicita autenticación:
1. Verifique el nombre de usuario: `TecnicoAudiovisual`.
2. Ingrese la contraseña asignada y presione **Ingresar al Sistema**.

---

## 2. Panel de Inicio

Desde la pantalla principal puede:
- Consultar los indicadores rápidos (**Aulas Teóricas**, **Laboratorios**, **Apartados Activos** y **Clases Oficiales**).
- Usar los accesos directos:
  - **Buscar Aulas Disponibles**
  - **Apartar un Aula**
  - **Ver Horarios de Aulas**
  - **Exportar PDF por Edificio**
- Explorar el directorio de espacios agrupados por edificio, filtrando por categoría, edificio o código (ej. `111`, `600`, `CUM`).

---

## 3. Búsqueda de Aulas Disponibles

1. Seleccione el **Día de la semana** (Lunes a Sábado).
2. Elija la **Hora de Inicio** y la **Hora de Fin** en formato de 12 horas (intervalos de 30 minutos).
3. Opcionalmente filtre por **Tipo de Aula** o **Capacidad Mínima**.
4. El sistema mostrará los resultados divididos por subtítulos de edificio:
   - **Aulas Disponibles:** tarjetas verdes con equipamiento; haga clic en **Ver Cuadrícula** o directamente en **Apartar Aula**.
   - **Aulas Ocupadas:** tarjetas informativas con la materia o apartado que ocupa el horario.

---

## 4. Cuadrícula Semanal (Horarios de Aulas)

1. Cambie de aula desde el selector superior (ordenadas numéricamente).
2. Utilice la barra de búsqueda o el selector de **Profesores** para resaltar materias específicas.
3. Identifique los estados por color:
   - **Verde:** Clase oficial del catálogo (muestra materia, docente y horario).
   - **Amarillo:** Apartado especial (muestra fecha, solicitante, motivo y técnico). Debajo del calendario también se enlistan los apartados del aula ordenados del más actual por fecha.
   - **Azul claro (`Libre`):** Espacio disponible; haga clic sobre cualquier celda libre para abrir el formulario de apartado con ese día y horario prellenados.
4. Puede descargar el horario individual en **Exportar Excel** o generar un paquete por edificio con **Exportar PDF por Edificio**.

---

## 5. Registrar y Consultar Apartados

### Nuevo Apartado
1. Seleccione el aula o laboratorio.
2. Indique el **Técnico Audiovisual** responsable y el nombre en **Apartado para**.
3. Seleccione la **Fecha**, **Hora de inicio** y **Hora de fin**.
4. Presione **Verificar Disponibilidad**. Si no existen traslapes con clases oficiales u otros apartados, confirme el registro. Si existe conflicto, el sistema detalla el motivo y ofrece volver al buscador.

### Lista de Apartados Realizados
Desde la barra superior (**Apartados**), consulte todos los apartados ordenados del más actual por fecha, realice búsquedas por solicitante/aula o libere horarios cancelando reservas.

---

## 6. Exportar Horarios en PDF por Edificio

1. Haga clic en **Exportar PDF por Edificio** (en Inicio, Barra superior o Cuadrícula).
2. Seleccione un edificio específico (`Edificio 100`, `Edificio 200`, ..., `CUM`) o **Todos los Edificios**.
3. Elija si desea incluir la columna de **Sábado** y los **Apartados activos**.
4. Presione **Descargar PDF** para obtener el documento institucional listo para impresión o distribución.

---

## 7. Funciones Exclusivas de Administrador

Haga clic en el botón discreto ubicado en la esquina inferior derecha e ingrese la clave de administrador para habilitar:
- **Gestionar Aulas y Laboratorios:** Crear nuevas aulas (se ordenan automáticamente en secuencia numérica), editar capacidad o equipamiento (cañón, clima, pantallas, mesas, mesa-bancos, sillas) y eliminar espacios.
- **Actualizar Catálogo Excel:** Subir un nuevo archivo `.xlsx` / `.xls` / `.csv`. Antes de confirmar el reemplazo, la pestaña de **Comparativa** muestra automáticamente las **clases dadas de baja** y las **clases nuevas programadas** con materia, maestro y aula.
- **Gestión de Técnicos Audiovisuales:** Dar de alta o eliminar técnicos de la lista desplegable de apartados.
