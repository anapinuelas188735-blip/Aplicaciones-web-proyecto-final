<%@ include file="/WEB-INF/views/jspf/header.jspf" %>

<section class="stats-grid" aria-label="Indicadores del sistema">
    <article class="stat-card">
        <h2>Edificios Registrados</h2>
        <p class="stat-value">${totalEdificios}</p>
    </article>
    <article class="stat-card">
        <h2>Aulas y Laboratorios</h2>
        <p class="stat-value">${totalAulas}</p>
    </article>
    <article class="stat-card">
        <h2>Clases Oficiales</h2>
        <p class="stat-value">${totalClases}</p>
    </article>
</section>

<section class="panel-section" aria-labelledby="apartados-title">
    <h2 id="apartados-title">Apartados Recientes (Ordenados del más actual por fecha)</h2>
    <div class="table-wrapper">
        <table class="data-table">
            <thead>
                <tr>
                    <th>Fecha</th>
                    <th>Horario</th>
                    <th>Aula</th>
                    <th>Solicitante</th>
                    <th>Tipo</th>
                    <th>Estado</th>
                </tr>
            </thead>
            <tbody>
                <c:forEach var="ap" items="${apartadosRecientes}">
                    <tr>
                        <td>${ap.fecha}</td>
                        <td>${ap.horaInicio} - ${ap.horaFin}</td>
                        <td>${ap.aulaNombre}</td>
                        <td>${ap.solicitante}</td>
                        <td>${ap.tipoEvento}</td>
                        <td><span class="badge badge-ok">${ap.estado}</span></td>
                    </tr>
                </c:forEach>
                <c:if test="${empty apartadosRecientes}">
                    <tr>
                        <td colspan="6">No hay apartados registrados actualmente.</td>
                    </tr>
                </c:if>
            </tbody>
        </table>
    </div>
</section>

<%@ include file="/WEB-INF/views/jspf/footer.jspf" %>
