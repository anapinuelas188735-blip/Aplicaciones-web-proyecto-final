package com.itson.aulas.api;

import com.google.gson.Gson;
import com.itson.aulas.dao.ApartadoDAO;
import com.itson.aulas.dao.AulaDAO;
import com.itson.aulas.dao.ClaseOficialDAO;
import com.itson.aulas.model.Aula;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;
import java.util.LinkedHashMap;
import java.util.Map;

/**
 * Endpoint REST para consultar el horario semanal consolidado de un aula (Lunes a Sabado).
 * GET /api/horarios?aulaId={id}
 */
@WebServlet("/api/horarios")
public class ApiHorariosServlet extends HttpServlet {

    private final Gson gson = new Gson();
    private final AulaDAO aulaDAO = new AulaDAO();
    private final ClaseOficialDAO claseDAO = new ClaseOficialDAO();
    private final ApartadoDAO apartadoDAO = new ApartadoDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        resp.setContentType("application/json;charset=UTF-8");
        String aulaIdStr = req.getParameter("aulaId");

        if (aulaIdStr == null || aulaIdStr.isBlank()) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            resp.getWriter().write("{\"error\":\"Debe especificar el parametro aulaId\"}");
            return;
        }

        try {
            int aulaId = Integer.parseInt(aulaIdStr);
            Aula aula = aulaDAO.obtenerPorId(aulaId);
            if (aula == null) {
                resp.setStatus(HttpServletResponse.SC_NOT_FOUND);
                resp.getWriter().write("{\"error\":\"El aula solicitada no existe\"}");
                return;
            }

            Map<String, Object> payload = new LinkedHashMap<>();
            payload.put("aula", aula);
            payload.put("clasesOficiales", claseDAO.listarPorAula(aulaId));
            payload.put("apartados", apartadoDAO.listar(aulaId));

            resp.setStatus(HttpServletResponse.SC_OK);
            resp.getWriter().write(gson.toJson(payload));
        } catch (NumberFormatException e) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            resp.getWriter().write("{\"error\":\"El parametro aulaId debe ser numerico\"}");
        } catch (SQLException e) {
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            resp.getWriter().write("{\"error\":\"Error al consultar horarios\"}");
        }
    }
}
