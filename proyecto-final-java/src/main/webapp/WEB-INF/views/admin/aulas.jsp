<%@ include file="/WEB-INF/views/jspf/header.jspf" %>

<section class="panel-section" aria-labelledby="form-aula-title">
    <h2 id="form-aula-title">
        <c:choose>
            <c:when test="${not empty aulaEditar}">Editar Aula: ${aulaEditar.nombre}</c:when>
            <c:otherwise>Registrar Nueva Aula o Laboratorio</c:otherwise>
        </c:choose>
    </h2>

    <form action="${pageContext.request.contextPath}/admin/aulas" method="post" class="grid-form">
        <c:if test="${not empty aulaEditar}">
            <input type="hidden" name="id" value="${aulaEditar.id}" />
        </c:if>

        <div class="field-group">
            <label for="edificioId">Edificio</label>
            <select id="edificioId" name="edificioId" required>
                <c:forEach var="ed" items="${edificios}">
                    <option value="${ed.id}" <c:if test="${aulaEditar.edificioId eq ed.id}">selected</c:if>>${ed.nombre}</option>
                </c:forEach>
            </select>
        </div>

        <div class="field-group">
            <label for="codigo">Código (ej. 111, 600, CUM)</label>
            <input id="codigo" name="codigo" type="text" required pattern="[A-Za-z0-9\-]{2,20}" value="${aulaEditar.codigo}" />
        </div>

        <div class="field-group">
            <label for="nombre">Nombre visible</label>
            <input id="nombre" name="nombre" type="text" required value="${aulaEditar.nombre}" />
        </div>

        <div class="field-group">
            <label for="tipo">Categoría</label>
            <select id="tipo" name="tipo" required>
                <option value="Aula Teórica" <c:if test="${aulaEditar.tipo eq 'Aula Teórica'}">selected</c:if>>Aula Teórica</option>
                <option value="Laboratorio" <c:if test="${aulaEditar.tipo eq 'Laboratorio'}">selected</c:if>>Laboratorio</option>
                <option value="Aula Magna" <c:if test="${aulaEditar.tipo eq 'Aula Magna'}">selected</c:if>>Aula Magna</option>
                <option value="Auditorio" <c:if test="${aulaEditar.tipo eq 'Auditorio'}">selected</c:if>>Auditorio</option>
            </select>
        </div>

        <div class="field-group">
            <label for="capacidad">Capacidad</label>
            <input id="capacidad" name="capacidad" type="number" min="5" max="300" required value="${not empty aulaEditar ? aulaEditar.capacidad : 35}" />
        </div>

        <div class="checkbox-row">
            <label><input type="checkbox" name="tieneCanon" <c:if test="${empty aulaEditar or aulaEditar.tieneCanon}">checked</c:if> /> Cañón</label>
            <label><input type="checkbox" name="tieneClima" <c:if test="${empty aulaEditar or aulaEditar.tieneClima}">checked</c:if> /> Clima</label>
            <label><input type="checkbox" name="tienePantallas" <c:if test="${aulaEditar.tienePantallas}">checked</c:if> /> Pantallas</label>
            <label><input type="checkbox" name="tieneMesas" <c:if test="${aulaEditar.tieneMesas}">checked</c:if> /> Mesas</label>
            <label><input type="checkbox" name="tieneMesabancos" <c:if test="${empty aulaEditar or aulaEditar.tieneMesabancos}">checked</c:if> /> Mesa-bancos</label>
            <label><input type="checkbox" name="tieneSillas" <c:if test="${aulaEditar.tieneSillas}">checked</c:if> /> Sillas</label>
        </div>

        <div class="form-actions">
            <button type="submit" class="btn-primary">Guardar Aula</button>
            <c:if test="${not empty aulaEditar}">
                <a href="${pageContext.request.contextPath}/admin/aulas" class="btn-secondary">Cancelar</a>
            </c:if>
        </div>
    </form>
</section>

<section class="panel-section" aria-labelledby="list-aulas-title">
    <h2 id="list-aulas-title">Catálogo de Aulas Ordenado</h2>

    <form action="${pageContext.request.contextPath}/admin/aulas" method="get" class="filter-bar">
        <select name="edificioId" aria-label="Filtrar por edificio">
            <option value="">Todos los edificios</option>
            <c:forEach var="ed" items="${edificios}">
                <option value="${ed.id}" <c:if test="${param.edificioId eq ed.id}">selected</c:if>>${ed.nombre}</option>
            </c:forEach>
        </select>
        <input type="text" name="q" value="${param.q}" placeholder="Buscar código o nombre..." />
        <button type="submit" class="btn-secondary">Filtrar</button>
    </form>

    <div class="table-wrapper">
        <table class="data-table">
            <thead>
                <tr>
                    <th>Edificio</th>
                    <th>Nombre</th>
                    <th>Tipo</th>
                    <th>Capacidad</th>
                    <th>Equipamiento</th>
                    <th>Acciones</th>
                </tr>
            </thead>
            <tbody>
                <c:forEach var="a" items="${aulas}">
                    <tr>
                        <td>${a.edificioNombre}</td>
                        <td><strong>${a.nombre}</strong></td>
                        <td>${a.tipo}</td>
                        <td>${a.capacidad}</td>
                        <td>
                            <c:if test="${a.tieneCanon}">Cañón </c:if>
                            <c:if test="${a.tieneClima}">• Clima </c:if>
                            <c:if test="${a.tienePantallas}">• Pantallas </c:if>
                            <c:if test="${a.tieneMesas}">• Mesas </c:if>
                            <c:if test="${a.tieneMesabancos}">• Mesa-bancos </c:if>
                            <c:if test="${a.tieneSillas}">• Sillas</c:if>
                        </td>
                        <td>
                            <a href="${pageContext.request.contextPath}/admin/aulas?action=edit&id=${a.id}" class="link-action">Editar</a> |
                            <a href="${pageContext.request.contextPath}/admin/aulas?action=delete&id=${a.id}" class="link-danger" onclick="return confirm('¿Eliminar esta aula?');">Eliminar</a>
                        </td>
                    </tr>
                </c:forEach>
            </tbody>
        </table>
    </div>
</section>

<%@ include file="/WEB-INF/views/jspf/footer.jspf" %>
