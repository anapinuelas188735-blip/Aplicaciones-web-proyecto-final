<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="Inicio de sesion administrativo para gestion de aulas y horarios" />
    <title>Iniciar Sesión — Administración</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/portal/css/styles.css" />
</head>
<body>
<main class="auth-layout">
    <section class="auth-card" aria-labelledby="login-title">
        <header class="auth-header">
            <img src="${pageContext.request.contextPath}/portal/img/logo-aulas.svg" alt="Icono institucional de aulas" width="48" height="48" />
            <h1 id="login-title">Acceso al Sistema</h1>
            <p>Módulo Clásico de Administración</p>
        </header>

        <c:if test="${not empty errorMsg}">
            <div class="alert alert-error" role="alert">${errorMsg}</div>
        </c:if>
        <c:if test="${param.error eq 'session_required'}">
            <div class="alert alert-error" role="alert">Debe iniciar sesión para acceder al panel administrativo.</div>
        </c:if>
        <c:if test="${param.msg eq 'logout'}">
            <div class="alert alert-success" role="status">Sesión cerrada correctamente.</div>
        </c:if>
        <c:if test="${param.msg eq 'registered'}">
            <div class="alert alert-success" role="status">Cuenta creada con éxito. Ahora puedes iniciar sesión.</div>
        </c:if>

        <form action="${pageContext.request.contextPath}/login" method="post" class="form-stack">
            <div class="field-group">
                <label for="username">Usuario</label>
                <input id="username" name="username" type="text" required minlength="3" placeholder="Ingrese su usuario" />
            </div>
            <div class="field-group">
                <label for="password">Contraseña</label>
                <input id="password" name="password" type="password" required minlength="6" placeholder="Ingrese su contraseña" />
            </div>
            <button type="submit" class="btn-primary">Ingresar</button>
        </form>

        <p class="auth-link">
            <a href="${pageContext.request.contextPath}/registro">Crear cuenta nueva</a> •
            <a href="${pageContext.request.contextPath}/portal/index.html">Ir al Portal Público →</a>
        </p>
    </section>
</main>
</body>
</html>
