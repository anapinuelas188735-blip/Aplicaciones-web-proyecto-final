package com.itson.aulas.api;

import com.google.gson.Gson;
import com.itson.aulas.dao.AulaDAO;
import com.itson.aulas.model.Aula;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;
import java.util.List;

/**
 * Endpoint REST para consultar aulas y laboratorios con filtros QueryString o por ID.
 * GET /api/aulas?edificioId=&tipo=&capacidadMin=&q=
 * GET /api/aulas/{id}
 */
@WebServlet("/api/aulas/*")
public class ApiAulasServlet extends HttpServlet {

    private final Gson gson = new Gson();
    private final AulaDAO aulaDAO = new AulaDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        resp.setContentType("application/json;charset=UTF-8");
        String pathInfo = req.getPathInfo();

        try {
            if (pathInfo != null && !"/".equals(pathInfo)) {
                int id = Integer.parseInt(pathInfo.substring(1));
                Aula aula = aulaDAO.obtenerPorId(id);
                if (aula == null) {
                    resp.setStatus(HttpServletResponse.SC_NOT_FOUND);
                    resp.getWriter().write("{\"error\":\"Aula no encontrada\"}");
                    return;
                }
                resp.setStatus(HttpServletResponse.SC_OK);
                resp.getWriter().write(gson.toJson(aula));
                return;
            }

            String edificioStr = req.getParameter("edificioId");
            String tipo = req.getParameter("tipo");
            String capStr = req.getParameter("capacidadMin");
            String q = req.getParameter("q");

            Integer edificioId = (edificioStr != null && !edificioStr.isBlank()) ? Integer.parseInt(edificioStr) : null;
            Integer capMin = (capStr != null && !capStr.isBlank()) ? Integer.parseInt(capStr) : null;

            List<Aula> aulas = aulaDAO.listar(edificioId, tipo, capMin, q);
            resp.setStatus(HttpServletResponse.SC_OK);
            resp.getWriter().write(gson.toJson(aulas));
        } catch (NumberFormatException e) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            resp.getWriter().write("{\"error\":\"Parametro numerico invalido\"}");
        } catch (SQLException e) {
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            resp.getWriter().write("{\"error\":\"Error al consultar aulas en base de datos\"}");
        }
    }
}
