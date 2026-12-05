package com.itson.aulas.controller;

import com.itson.aulas.dao.AulaDAO;
import com.itson.aulas.dao.EdificioDAO;
import com.itson.aulas.model.Aula;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;

/**
 * Controlador MVC para CRUD completo de Aulas y Laboratorios en el modulo clasico JSP.
 */
@WebServlet("/admin/aulas")
public class AulaAdminServlet extends HttpServlet {

    private final AulaDAO aulaDAO = new AulaDAO();
    private final EdificioDAO edificioDAO = new EdificioDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        req.setCharacterEncoding("UTF-8");
        String action = req.getParameter("action");

        try {
            if ("delete".equals(action)) {
                int id = Integer.parseInt(req.getParameter("id"));
                aulaDAO.eliminar(id);
                req.getSession().setAttribute("flashSuccess", "Aula eliminada correctamente.");
                resp.sendRedirect(req.getContextPath() + "/admin/aulas");
                return;
            }

            if ("edit".equals(action)) {
                int id = Integer.parseInt(req.getParameter("id"));
                req.setAttribute("aulaEditar", aulaDAO.obtenerPorId(id));
            }

            String filtroEdificio = req.getParameter("edificioId");
            Integer edificioId = (filtroEdificio != null && !filtroEdificio.isBlank())
                    ? Integer.parseInt(filtroEdificio)
                    : null;
            String busqueda = req.getParameter("q");

            req.setAttribute("edificios", edificioDAO.listarTodos());
            req.setAttribute("aulas", aulaDAO.listar(edificioId, null, null, busqueda));
            req.getRequestDispatcher("/WEB-INF/views/admin/aulas.jsp").forward(req, resp);
        } catch (SQLException | NumberFormatException e) {
            throw new ServletException("Error al gestionar aulas", e);
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        req.setCharacterEncoding("UTF-8");

        try {
            String idParam = req.getParameter("id");
            Aula aula = new Aula();
            aula.setEdificioId(Integer.parseInt(req.getParameter("edificioId")));
            aula.setCodigo(req.getParameter("codigo").trim());
            aula.setNombre(req.getParameter("nombre").trim());
            aula.setTipo(req.getParameter("tipo"));
            aula.setCapacidad(Integer.parseInt(req.getParameter("capacidad")));
            aula.setTieneCanon(req.getParameter("tieneCanon") != null);
            aula.setTieneClima(req.getParameter("tieneClima") != null);
            aula.setTienePantallas(req.getParameter("tienePantallas") != null);
            aula.setTieneMesas(req.getParameter("tieneMesas") != null);
            aula.setTieneMesabancos(req.getParameter("tieneMesabancos") != null);
            aula.setTieneSillas(req.getParameter("tieneSillas") != null);

            if (idParam == null || idParam.isBlank()) {
                aulaDAO.crear(aula);
                req.getSession().setAttribute("flashSuccess", "Aula '" + aula.getNombre() + "' creada correctamente.");
            } else {
                aula.setId(Integer.parseInt(idParam));
                aulaDAO.actualizar(aula);
                req.getSession().setAttribute("flashSuccess", "Aula '" + aula.getNombre() + "' actualizada correctamente.");
            }
            resp.sendRedirect(req.getContextPath() + "/admin/aulas");
        } catch (Exception e) {
            req.getSession().setAttribute("flashError", "Error al guardar aula: " + e.getMessage());
            resp.sendRedirect(req.getContextPath() + "/admin/aulas");
        }
    }
}
