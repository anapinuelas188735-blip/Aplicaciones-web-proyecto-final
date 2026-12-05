package com.itson.aulas.controller;

import com.itson.aulas.dao.ApartadoDAO;
import com.itson.aulas.dao.AulaDAO;
import com.itson.aulas.dao.ClaseOficialDAO;
import com.itson.aulas.dao.EdificioDAO;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;

import java.io.IOException;
import java.sql.SQLException;

/**
 * Controlador del panel principal de administracion (Enfoque Clasico MVC).
 */
@WebServlet("/admin/dashboard")
public class AdminDashboardServlet extends HttpServlet {

    private final AulaDAO aulaDAO = new AulaDAO();
    private final EdificioDAO edificioDAO = new EdificioDAO();
    private final ClaseOficialDAO claseDAO = new ClaseOficialDAO();
    private final ApartadoDAO apartadoDAO = new ApartadoDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        try {
            req.setAttribute("totalAulas", aulaDAO.listar(null, null, null, null).size());
            req.setAttribute("totalEdificios", edificioDAO.listarTodos().size());
            req.setAttribute("totalClases", claseDAO.listarPorAula(null).size());
            req.setAttribute("apartadosRecientes", apartadoDAO.listar(null));

            req.getRequestDispatcher("/WEB-INF/views/admin/dashboard.jsp").forward(req, resp);
        } catch (SQLException e) {
            throw new ServletException("Error al cargar metricas del panel de administracion", e);
        }
    }
}
