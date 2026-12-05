<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" isErrorPage="true" %>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>403 — Acceso Denegado</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/portal/css/styles.css" />
</head>
<body>
<main class="error-page">
    <article class="error-card">
        <h1>403</h1>
        <h2>Acceso Denegado</h2>
        <p>No cuentas con permisos de administrador suficientes para acceder a este recurso.</p>
        <a href="${pageContext.request.contextPath}/portal/index.html" class="btn-primary">Volver al Portal</a>
    </article>
</main>
</body>
</html>
