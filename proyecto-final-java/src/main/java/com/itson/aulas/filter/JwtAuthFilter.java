package com.itson.aulas.filter;

import com.google.gson.JsonObject;
import com.itson.aulas.util.JwtUtil;
import jakarta.servlet.*;
import jakarta.servlet.annotation.WebFilter;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;

/**
 * Filtro de autenticacion JWT para endpoints protegidos de la API REST (/api/apartados/*).
 * Valida el encabezado Authorization: Bearer <token> y expone los claims en request.
 */
@WebFilter("/api/apartados/*")
public class JwtAuthFilter implements Filter {

    @Override
    public void doFilter(ServletRequest request, ServletResponse response, FilterChain chain)
            throws IOException, ServletException {
        HttpServletRequest req = (HttpServletRequest) request;
        HttpServletResponse res = (HttpServletResponse) response;
        res.setContentType("application/json;charset=UTF-8");

        String authHeader = req.getHeader("Authorization");
        if (authHeader == null || !authHeader.startsWith("Bearer ")) {
            res.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            res.getWriter().write("{\"error\":\"Token JWT faltante o invalido en header Authorization\"}");
            return;
        }

        String token = authHeader.substring(7).trim();
        JsonObject claims = JwtUtil.validateAndParse(token);
        if (claims == null) {
            res.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            res.getWriter().write("{\"error\":\"Token JWT expirado o firma invalida\"}");
            return;
        }

        req.setAttribute("jwtUserId", claims.get("uid").getAsInt());
        req.setAttribute("jwtUsername", claims.get("sub").getAsString());
        req.setAttribute("jwtRole", claims.get("rol").getAsString());

        chain.doFilter(request, response);
    }
}
