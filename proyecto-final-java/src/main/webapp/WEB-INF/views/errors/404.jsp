<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" isErrorPage="true" %>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>404 — Recurso no encontrado</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/portal/css/styles.css" />
</head>
<body>
<main class="error-page">
    <article class="error-card">
        <h1>404</h1>
        <h2>Página o recurso no encontrado</h2>
        <p>La ruta solicitada no existe o fue reubicada dentro del sistema de aulas.</p>
        <a href="${pageContext.request.contextPath}/portal/index.html" class="btn-primary">Volver al Portal</a>
    </article>
</main>
</body>
</html>
