package com.itson.aulas.api;

import com.google.gson.Gson;
import com.google.gson.JsonObject;
import com.itson.aulas.dao.UsuarioDAO;
import com.itson.aulas.model.Usuario;
import com.itson.aulas.util.JwtUtil;
import com.itson.aulas.util.PasswordUtil;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.BufferedReader;
import java.io.IOException;
import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Endpoint REST publico para autenticacion y emision de tokens JWT.
 * POST /api/auth/login
 */
@WebServlet("/api/auth/login")
public class ApiAuthServlet extends HttpServlet {

    private final Gson gson = new Gson();
    private final UsuarioDAO usuarioDAO = new UsuarioDAO();

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        req.setCharacterEncoding("UTF-8");
        resp.setContentType("application/json;charset=UTF-8");

        StringBuilder sb = new StringBuilder();
        try (BufferedReader reader = req.getReader()) {
            String line;
            while ((line = reader.readLine()) != null) sb.append(line);
        }

        JsonObject body = gson.fromJson(sb.toString(), JsonObject.class);
        if (body == null || !body.has("username") || !body.has("password")) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            resp.getWriter().write("{\"error\":\"Se requieren username y password en JSON\"}");
            return;
        }

        String username = body.get("username").getAsString().trim();
        String password = body.get("password").getAsString();

        try {
            Usuario user = usuarioDAO.buscarPorUsername(username);
            if (user == null || !PasswordUtil.matches(password, user.getPasswordHash())) {
                resp.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
                resp.getWriter().write("{\"error\":\"Credenciales incorrectas\"}");
                return;
            }

            String token = JwtUtil.generateToken(user.getId(), user.getUsername(), user.getRolNombre());
            Map<String, Object> result = new LinkedHashMap<>();
            result.put("token", token);
            result.put("username", user.getUsername());
            result.put("nombreCompleto", user.getNombreCompleto());
            result.put("rol", user.getRolNombre());

            resp.setStatus(HttpServletResponse.SC_OK);
            resp.getWriter().write(gson.toJson(result));
        } catch (SQLException e) {
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            resp.getWriter().write("{\"error\":\"Error interno al autenticar usuario\"}");
        }
    }
}
