package com.itson.aulas.controller;

import com.itson.aulas.dao.UsuarioDAO;
import com.itson.aulas.model.Usuario;
import com.itson.aulas.util.PasswordUtil;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.*;

import java.io.IOException;
import java.sql.SQLException;

/**
 * Controlador MVC clasico para inicio y cierre de sesion del modulo administrativo.
 */
@WebServlet(urlPatterns = {"/login", "/logout", "/registro"})
public class AuthServlet extends HttpServlet {

    private final UsuarioDAO usuarioDAO = new UsuarioDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        String path = req.getServletPath();
        if ("/logout".equals(path)) {
            HttpSession session = req.getSession(false);
            if (session != null) {
                session.invalidate();
            }
            resp.sendRedirect(req.getContextPath() + "/login?msg=logout");
            return;
        }
        if ("/registro".equals(path)) {
            req.getRequestDispatcher("/WEB-INF/views/admin/registro.jsp").forward(req, resp);
            return;
        }
        req.getRequestDispatcher("/WEB-INF/views/admin/login.jsp").forward(req, resp);
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        req.setCharacterEncoding("UTF-8");
        if ("/registro".equals(req.getServletPath())) {
            procesarRegistro(req, resp);
            return;
        }

        String username = req.getParameter("username");
        String password = req.getParameter("password");

        if (username == null || username.isBlank() || password == null || password.isBlank()) {
            req.setAttribute("errorMsg", "Debe ingresar usuario y contraseña.");
            req.getRequestDispatcher("/WEB-INF/views/admin/login.jsp").forward(req, resp);
            return;
        }

        try {
            Usuario usuario = usuarioDAO.buscarPorUsername(username.trim());
            if (usuario == null || !PasswordUtil.matches(password, usuario.getPasswordHash())) {
                req.setAttribute("errorMsg", "Credenciales invalidas. Verifique su usuario y contraseña.");
                req.getRequestDispatcher("/WEB-INF/views/admin/login.jsp").forward(req, resp);
                return;
            }

            HttpSession session = req.getSession(true);
            session.setAttribute("usuarioAutenticado", usuario);
            session.setMaxInactiveInterval(60 * 60); // 1 hora

            if ("ADMIN".equalsIgnoreCase(usuario.getRolNombre())) {
                resp.sendRedirect(req.getContextPath() + "/admin/dashboard");
            } else {
                resp.sendRedirect(req.getContextPath() + "/portal/index.html");
            }
        } catch (SQLException e) {
            throw new ServletException("Error al consultar credenciales en base de datos", e);
        }
    }

    private void procesarRegistro(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        String username = req.getParameter("username");
        String nombreCompleto = req.getParameter("nombreCompleto");
        String email = req.getParameter("email");
        String password = req.getParameter("password");

        if (username == null || username.isBlank() || nombreCompleto == null || nombreCompleto.isBlank()
                || email == null || email.isBlank() || password == null || password.length() < 6) {
            req.setAttribute("errorMsg", "Complete todos los campos y use una contraseña de al menos 6 caracteres.");
            req.getRequestDispatcher("/WEB-INF/views/admin/registro.jsp").forward(req, resp);
            return;
        }

        try {
            if (usuarioDAO.existeUsernameOEmail(username.trim(), email.trim())) {
                req.setAttribute("errorMsg", "El nombre de usuario o correo ya está registrado.");
                req.getRequestDispatcher("/WEB-INF/views/admin/registro.jsp").forward(req, resp);
                return;
            }

            Usuario nuevo = new Usuario();
            nuevo.setUsername(username.trim());
            nuevo.setNombreCompleto(nombreCompleto.trim());
            nuevo.setEmail(email.trim());
            nuevo.setPasswordHash(PasswordUtil.sha256(password));

            // El registro publico siempre asigna el rol base TECNICO por seguridad
            usuarioDAO.registrar(nuevo, "TECNICO");
            resp.sendRedirect(req.getContextPath() + "/login?msg=registered");
        } catch (SQLException e) {
            throw new ServletException("Error al registrar usuario", e);
        }
    }
}
