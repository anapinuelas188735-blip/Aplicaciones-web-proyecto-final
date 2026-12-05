package com.itson.aulas.filter;

import jakarta.servlet.*;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;

/**
 * Filtro de autenticacion para el modulo clasico de administracion (/admin/*).
 * Garantiza que unicamente usuarios con sesion iniciada accedan a las vistas JSP protegidas.
 */
@WebFilter("/admin/*")
public class AuthFilter implements Filter {

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest req = (HttpServletRequest) request;
        HttpServletResponse res = (HttpServletResponse) response;
        HttpSession session = req.getSession(false);

        if (session == null || session.getAttribute("usuarioAutenticado") == null) {
            res.sendRedirect(req.getContextPath() + "/login?error=session_required");
            return;
        }
        chain.doFilter(request, response);
    }
}
