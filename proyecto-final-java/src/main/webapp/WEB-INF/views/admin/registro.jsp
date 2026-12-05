<%@ page contentType="text/html; charset=UTF-8" pageEncoding="UTF-8" %>
<%@ taglib prefix="c" uri="jakarta.tags.core" %>
<!DOCTYPE html>
<html lang="es">
<head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="description" content="Registro de cuentas de técnico audiovisual en el Sistema de Aulas" />
    <title>Registro de Usuario — Sistema de Aulas</title>
    <link rel="stylesheet" href="${pageContext.request.contextPath}/portal/css/styles.css" />
</head>
<body>
<main class="auth-layout">
    <section class="auth-card" aria-labelledby="register-title">
        <header class="auth-header">
            <img src="${pageContext.request.contextPath}/portal/img/logo-aulas.svg" alt="Icono institucional de aulas" width="48" height="48" />
            <h1 id="register-title">Registro de Usuario</h1>
            <p>Cuenta de Técnico Audiovisual (Rol TECNICO)</p>
        </header>

        <c:if test="${not empty errorMsg}">
            <div class="alert alert-error" role="alert">${errorMsg}</div>
        </c:if>

        <form action="${pageContext.request.contextPath}/registro" method="post" class="form-stack">
            <div class="field-group">
                <label for="nombreCompleto">Nombre completo</label>
                <input id="nombreCompleto" name="nombreCompleto" type="text" required minlength="3" placeholder="Ej. Aylin Torres" />
            </div>
            <div class="field-group">
                <label for="username">Usuario</label>
                <input id="username" name="username" type="text" required minlength="3" pattern="[A-Za-z0-9._-]{3,40}" placeholder="Ej. aylin.torres" />
            </div>
            <div class="field-group">
                <label for="email">Correo institucional</label>
                <input id="email" name="email" type="email" required placeholder="usuario@itson.edu.mx" />
            </div>
            <div class="field-group">
                <label for="password">Contraseña</label>
                <input id="password" name="password" type="password" required minlength="6" placeholder="Mínimo 6 caracteres" />
            </div>
            <button type="submit" class="btn-primary">Crear Cuenta</button>
        </form>

        <p class="auth-link">
            <a href="${pageContext.request.contextPath}/login">¿Ya tienes cuenta? Inicia sesión →</a>
        </p>
    </section>
</main>
</body>
</html>
