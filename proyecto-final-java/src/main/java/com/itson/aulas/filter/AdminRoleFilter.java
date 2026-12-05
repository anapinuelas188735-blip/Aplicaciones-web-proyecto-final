package com.itson.aulas.filter;

import com.itson.aulas.model.Usuario;
import jakarta.servlet.*;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import java.io.IOException;

/**
 * Filtro de autorizacion por rol para /admin/*.
 * Permite el paso unicamente a usuarios cuyo rol sea ADMIN (retorna 403 en caso contrario).
 */
@WebFilter("/admin/*")
public class AdminRoleFilter implements Filter {

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest req = (HttpServletRequest) request;
        HttpServletResponse res = (HttpServletResponse) response;
        HttpSession session = req.getSession(false);

        Usuario usuario = (session != null) ? (Usuario) session.getAttribute("usuarioAutenticado") : null;
        if (usuario == null || !"ADMIN".equalsIgnoreCase(usuario.getRolNombre())) {
            res.sendError(HttpServletResponse.SC_FORBIDDEN, "Acceso denegado: requiere rol ADMIN.");
            return;
        }
        chain.doFilter(request, response);
    }
}
