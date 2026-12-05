package com.itson.aulas.api;

import com.google.gson.Gson;
import com.google.gson.JsonObject;
import com.itson.aulas.dao.ApartadoDAO;
import com.itson.aulas.model.Apartado;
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
 * Endpoint REST protegido por JWT para gestion completa de apartados.
 * Soporta GET, POST, PUT y DELETE con codigos de estado 200, 201, 400, 401, 404, 409 y 500.
 */
@WebServlet("/api/apartados/*")
public class ApiApartadosServlet extends HttpServlet {

    private final Gson gson = new Gson();
    private final ApartadoDAO apartadoDAO = new ApartadoDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        resp.setContentType("application/json;charset=UTF-8");
        try {
            String aulaStr = req.getParameter("aulaId");
            Integer aulaId = (aulaStr != null && !aulaStr.isBlank()) ? Integer.parseInt(aulaStr) : null;
            resp.setStatus(HttpServletResponse.SC_OK);
            resp.getWriter().write(gson.toJson(apartadoDAO.listar(aulaId)));
        } catch (NumberFormatException e) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            resp.getWriter().write("{\"error\":\"aulaId invalido\"}");
        } catch (SQLException e) {
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            resp.getWriter().write("{\"error\":\"Error al obtener apartados\"}");
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        req.setCharacterEncoding("UTF-8");
        resp.setContentType("application/json;charset=UTF-8");

        JsonObject body = leerJsonBody(req);
        if (body == null || !body.has("aulaId") || !body.has("solicitante")
                || !body.has("correoSolicitante") || !body.has("fecha")
                || !body.has("horaInicio") || !body.has("horaFin")) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            resp.getWriter().write("{\"error\":\"Faltan campos obligatorios del apartado\"}");
            return;
        }

        try {
            int aulaId = body.get("aulaId").getAsInt();
            String fecha = body.get("fecha").getAsString();
            String horaInicio = body.get("horaInicio").getAsString();
            String horaFin = body.get("horaFin").getAsString();

            if (horaFin.compareTo(horaInicio) <= 0) {
                resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
                resp.getWriter().write("{\"error\":\"La hora de fin debe ser posterior a la hora de inicio\"}");
                return;
            }

            String conflicto = apartadoDAO.verificarConflicto(aulaId, fecha, horaInicio, horaFin);
            if (conflicto != null) {
                resp.setStatus(HttpServletResponse.SC_CONFLICT);
                resp.getWriter().write("{\"error\":\"" + conflicto.replace("\"", "'") + "\"}");
                return;
            }

            Apartado ap = new Apartado();
            ap.setAulaId(aulaId);
            ap.setUsuarioId((Integer) req.getAttribute("jwtUserId"));
            ap.setSolicitante(body.get("solicitante").getAsString().trim());
            ap.setCorreoSolicitante(body.get("correoSolicitante").getAsString().trim());
            ap.setTecnicoResponsable(body.has("tecnicoResponsable")
                    ? body.get("tecnicoResponsable").getAsString()
                    : String.valueOf(req.getAttribute("jwtUsername")));
            ap.setFecha(fecha);
            ap.setHoraInicio(horaInicio);
            ap.setHoraFin(horaFin);
            ap.setTipoEvento(body.has("tipoEvento") ? body.get("tipoEvento").getAsString() : "Clase Extra");
            ap.setRequiereSoporteAv(!body.has("requiereSoporteAv") || body.get("requiereSoporteAv").getAsBoolean());
            ap.setMotivo(body.has("motivo") ? body.get("motivo").getAsString().trim() : "Apartado desde portal");
            ap.setArchivoAdjunto(body.has("archivoAdjunto") ? body.get("archivoAdjunto").getAsString() : null);

            int newId = apartadoDAO.crear(ap);
            ap.setId(newId);
            ap.setEstado("Confirmado");

            resp.setStatus(HttpServletResponse.SC_CREATED);
            resp.getWriter().write(gson.toJson(ap));
        } catch (Exception e) {
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            resp.getWriter().write("{\"error\":\"No se pudo registrar el apartado\"}");
        }
    }

    @Override
    protected void doPut(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        req.setCharacterEncoding("UTF-8");
        resp.setContentType("application/json;charset=UTF-8");
        Integer id = extraerIdPath(req);
        if (id == null) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            resp.getWriter().write("{\"error\":\"Debe indicar el ID del apartado en la ruta /api/apartados/{id}\"}");
            return;
        }

        JsonObject body = leerJsonBody(req);
        if (body == null || !body.has("estado")) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            resp.getWriter().write("{\"error\":\"Debe enviar el campo estado en JSON\"}");
            return;
        }

        try {
            Apartado existente = apartadoDAO.obtenerPorId(id);
            if (existente == null) {
                resp.setStatus(HttpServletResponse.SC_NOT_FOUND);
                resp.getWriter().write("{\"error\":\"Apartado no encontrado\"}");
                return;
            }
            String motivo = body.has("motivo") ? body.get("motivo").getAsString() : existente.getMotivo();
            String estado = body.get("estado").getAsString();
            apartadoDAO.actualizar(id, motivo, estado);

            Map<String, Object> out = new LinkedHashMap<>();
            out.put("mensaje", "Apartado actualizado");
            out.put("id", id);
            out.put("estado", estado);
            resp.setStatus(HttpServletResponse.SC_OK);
            resp.getWriter().write(gson.toJson(out));
        } catch (SQLException e) {
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            resp.getWriter().write("{\"error\":\"Error al actualizar apartado\"}");
        }
    }

    @Override
    protected void doDelete(HttpServletRequest req, HttpServletResponse resp) throws IOException {
        resp.setContentType("application/json;charset=UTF-8");
        Integer id = extraerIdPath(req);
        if (id == null) {
            resp.setStatus(HttpServletResponse.SC_BAD_REQUEST);
            resp.getWriter().write("{\"error\":\"Debe indicar el ID del apartado en /api/apartados/{id}\"}");
            return;
        }

        try {
            boolean deleted = apartadoDAO.eliminar(id);
            if (!deleted) {
                resp.setStatus(HttpServletResponse.SC_NOT_FOUND);
                resp.getWriter().write("{\"error\":\"Apartado no encontrado\"}");
                return;
            }
            resp.setStatus(HttpServletResponse.SC_OK);
            resp.getWriter().write("{\"mensaje\":\"Apartado eliminado y horario liberado\"}");
        } catch (SQLException e) {
            resp.setStatus(HttpServletResponse.SC_INTERNAL_SERVER_ERROR);
            resp.getWriter().write("{\"error\":\"Error al eliminar apartado\"}");
        }
    }

    private JsonObject leerJsonBody(HttpServletRequest req) throws IOException {
        StringBuilder sb = new StringBuilder();
        try (BufferedReader reader = req.getReader()) {
            String line;
            while ((line = reader.readLine()) != null) sb.append(line);
        }
        return gson.fromJson(sb.toString(), JsonObject.class);
    }

    private Integer extraerIdPath(HttpServletRequest req) {
        String path = req.getPathInfo();
        if (path == null || "/".equals(path)) return null;
        try {
            return Integer.parseInt(path.substring(1));
        } catch (NumberFormatException e) {
            return null;
        }
    }
}
