package com.itson.aulas.api;

import com.google.gson.Gson;
import com.itson.aulas.dao.EdificioDAO;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;

/**
 * Endpoint REST para consultar el catalogo de edificios universitarios.
 * GET /api/edificios
 */
@WebServlet("/api/edificios")
public class ApiEdificiosServlet extends HttpServlet {

    private final Gson gson = new Gson();
    private final EdificioDAO edificioDAO = new EdificioDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        resp.setContentType("application/json;charset=UTF-8");
        try {
            resp.setStatus(HttpServletResponse.SC_OK);
            resp.getWriter().write(gson.toJson(edificioDAO.listarTodos()));
        } catch (SQLException e) {
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            resp.getWriter().write("{\"error\":\"Error al consultar edificios\"}");
        }
    }
}
