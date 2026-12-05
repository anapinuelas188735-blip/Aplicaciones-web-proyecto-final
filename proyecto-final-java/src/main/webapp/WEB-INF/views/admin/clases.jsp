<%@ include file="/WEB-INF/views/jspf/header.jspf" %>

<section class="panel-section" aria-labelledby="upload-title">
    <h2 id="upload-title">Cargar Catálogo de Clases al Servidor (.csv / .xlsx)</h2>
    <form action="${pageContext.request.contextPath}/admin/clases?action=uploadCatalog" method="post" enctype="multipart/form-data" class="grid-form">
        <div class="field-group">
            <label for="archivoCatalogo">Archivo del catálogo oficial</label>
            <input id="archivoCatalogo" name="archivoCatalogo" type="file" accept=".csv,.xlsx,.xls" required />
        </div>
        <div class="form-actions">
            <button type="submit" class="btn-primary">Subir y Procesar en Servidor</button>
        </div>
    </form>
</section>

<section class="panel-section" aria-labelledby="nueva-clase-title">
    <h2 id="nueva-clase-title">Agregar Clase Oficial (Incluye Sábado)</h2>
    <form action="${pageContext.request.contextPath}/admin/clases" method="post" class="grid-form">
        <div class="field-group">
            <label for="aulaId">Aula</label>
            <select id="aulaId" name="aulaId" required>
                <c:forEach var="a" items="${aulas}">
                    <option value="${a.id}">${a.nombre} (${a.edificioNombre})</option>
                </c:forEach>
            </select>
        </div>
        <div class="field-group">
            <label for="materia">Materia</label>
            <input id="materia" name="materia" type="text" required />
        </div>
        <div class="field-group">
            <label for="docente">Docente</label>
            <input id="docente" name="docente" type="text" required />
        </div>
        <div class="field-group">
            <label for="nrc">NRC</label>
            <input id="nrc" name="nrc" type="text" />
        </div>
        <div class="field-group">
            <label for="carrera">Carrera</label>
            <input id="carrera" name="carrera" type="text" />
        </div>
        <div class="field-group">
            <label for="diaSemana">Día</label>
            <select id="diaSemana" name="diaSemana" required>
                <option value="Lunes">Lunes</option>
                <option value="Martes">Martes</option>
                <option value="Miércoles">Miércoles</option>
                <option value="Jueves">Jueves</option>
                <option value="Viernes">Viernes</option>
                <option value="Sábado">Sábado</option>
            </select>
        </div>
        <div class="field-group">
            <label for="horaInicio">Hora Inicio</label>
            <input id="horaInicio" name="horaInicio" type="time" step="1800" min="07:00" max="19:30" required />
        </div>
        <div class="field-group">
            <label for="horaFin">Hora Fin</label>
            <input id="horaFin" name="horaFin" type="time" step="1800" min="07:30" max="20:00" required />
        </div>
        <div class="form-actions">
            <button type="submit" class="btn-primary">Registrar Clase</button>
        </div>
    </form>
</section>

<section class="panel-section" aria-labelledby="clases-list-title">
    <h2 id="clases-list-title">Listado de Clases Oficiales</h2>
    <div class="table-wrapper">
        <table class="data-table">
            <thead>
                <tr>
                    <th>Aula</th>
                    <th>Día</th>
                    <th>Horario</th>
                    <th>Materia</th>
                    <th>Docente</th>
                    <th>Acción</th>
                </tr>
            </thead>
            <tbody>
                <c:forEach var="c" items="${clases}">
                    <tr>
                        <td>${c.aulaNombre}</td>
                        <td>${c.diaSemana}</td>
                        <td>${c.horaInicio} - ${c.horaFin}</td>
                        <td><strong>${c.materia}</strong></td>
                        <td>${c.docente}</td>
                        <td>
                            <a href="${pageContext.request.contextPath}/admin/clases?action=delete&id=${c.id}" class="link-danger" onclick="return confirm('¿Eliminar esta clase?');">Eliminar</a>
                        </td>
                    </tr>
                </c:forEach>
            </tbody>
        </table>
    </div>
</section>

<section class="panel-section" aria-labelledby="archivos-list-title">
    <h2 id="archivos-list-title">Archivos de Catálogo Cargados al Servidor</h2>
    <div class="table-wrapper">
        <table class="data-table">
            <thead>
                <tr>
                    <th>Archivo</th>
                    <th>Registros Importados</th>
                    <th>Subido Por</th>
                    <th>Fecha</th>
                </tr>
            </thead>
            <tbody>
                <c:forEach var="arch" items="${archivosSubidos}">
                    <tr>
                        <td><strong>${arch.nombreArchivo}</strong></td>
                        <td>${arch.totalRegistros}</td>
                        <td>${arch.username}</td>
                        <td>${arch.fechaSubida}</td>
                    </tr>
                </c:forEach>
                <c:if test="${empty archivosSubidos}">
                    <tr>
                        <td colspan="4">Aún no se han cargado archivos desde el panel.</td>
                    </tr>
                </c:if>
            </tbody>
        </table>
    </div>
</section>

<%@ include file="/WEB-INF/views/jspf/footer.jspf" %>
