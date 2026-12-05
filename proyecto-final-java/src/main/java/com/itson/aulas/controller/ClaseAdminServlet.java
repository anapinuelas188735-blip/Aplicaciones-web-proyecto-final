package com.itson.aulas.controller;

import com.itson.aulas.dao.AulaDAO;
import com.itson.aulas.dao.ClaseOficialDAO;
import com.itson.aulas.model.Aula;
import com.itson.aulas.model.ClaseOficial;
import com.itson.aulas.model.Usuario;
import jakarta.servlet.ServletException;
import jakarta.servlet.annotation.MultipartConfig;
import jakarta.servlet.annotation.WebServlet;
import jakarta.servlet.http.HttpServlet;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.Part;

import java.io.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.sql.SQLException;
import java.util.List;

/**
 * Controlador MVC para CRUD de Clases Oficiales y carga de archivos de catalogo al servidor.
 * Implementa reglas institucionales (LG0811 -> Lab 600, AG-CUM -> CUM, exclusion LG0202).
 */
@WebServlet("/admin/clases")
@MultipartConfig(
    fileSizeThreshold = 1024 * 1024,      // 1 MB
    maxFileSize = 1024 * 1024 * 10,       // 10 MB
    maxRequestSize = 1024 * 1024 * 15     // 15 MB
)
public class ClaseAdminServlet extends HttpServlet {

    private final ClaseOficialDAO claseDAO = new ClaseOficialDAO();
    private final AulaDAO aulaDAO = new AulaDAO();

    @Override
    protected void doGet(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        String action = req.getParameter("action");
        try {
            if ("delete".equals(action)) {
                int id = Integer.parseInt(req.getParameter("id"));
                claseDAO.eliminar(id);
                req.getSession().setAttribute("flashSuccess", "Clase oficial eliminada del catalogo.");
                resp.sendRedirect(req.getContextPath() + "/admin/clases");
                return;
            }

            req.setAttribute("aulas", aulaDAO.listar(null, null, null, null));
            req.setAttribute("clases", claseDAO.listarPorAula(null));
            req.setAttribute("archivosSubidos", claseDAO.listarArchivosSubidos());
            req.getRequestDispatcher("/WEB-INF/views/admin/clases.jsp").forward(req, resp);
        } catch (SQLException e) {
            throw new ServletException("Error al consultar clases oficiales", e);
        }
    }

    @Override
    protected void doPost(HttpServletRequest req, HttpServletResponse resp)
            throws ServletException, IOException {
        req.setCharacterEncoding("UTF-8");
        String action = req.getParameter("action");

        try {
            if ("uploadCatalog".equals(action)) {
                procesarArchivoCatalogo(req);
            } else {
                ClaseOficial clase = new ClaseOficial();
                clase.setAulaId(Integer.parseInt(req.getParameter("aulaId")));
                clase.setMateria(req.getParameter("materia").trim());
                clase.setDocente(req.getParameter("docente").trim());
                clase.setNrc(req.getParameter("nrc"));
                clase.setCarrera(req.getParameter("carrera"));
                clase.setDiaSemana(req.getParameter("diaSemana"));
                clase.setHoraInicio(req.getParameter("horaInicio"));
                clase.setHoraFin(req.getParameter("horaFin"));

                claseDAO.crear(clase);
                req.getSession().setAttribute("flashSuccess", "Clase '" + clase.getMateria() + "' agregada correctamente.");
            }
        } catch (Exception e) {
            req.getSession().setAttribute("flashError", "Error al procesar solicitud: " + e.getMessage());
        }
        resp.sendRedirect(req.getContextPath() + "/admin/clases");
    }

    private void procesarArchivoCatalogo(HttpServletRequest req) throws Exception {
        Part filePart = req.getPart("archivoCatalogo");
        if (filePart == null || filePart.getSize() == 0) {
            throw new IllegalArgumentException("Debe seleccionar un archivo para subir al servidor.");
        }

        String submittedName = Paths.get(filePart.getSubmittedFileName()).getFileName().toString();
        String uploadDirStr = System.getProperty("upload.dir", System.getProperty("java.io.tmpdir") + File.separator + "aulas_uploads");
        Path uploadDir = Paths.get(uploadDirStr);
        Files.createDirectories(uploadDir);

        String safeFileName = System.currentTimeMillis() + "_" + submittedName.replaceAll("[^a-zA-Z0-9._-]", "_");
        Path targetPath = uploadDir.resolve(safeFileName);
        try (InputStream is = filePart.getInputStream()) {
            Files.copy(is, targetPath, StandardCopyOption.REPLACE_EXISTING);
        }

        int importedCount = 0;
        if (submittedName.toLowerCase().endsWith(".csv")) {
            List<Aula> todasLasAulas = aulaDAO.listar(null, null, null, null);
            try (BufferedReader br = Files.newBufferedReader(targetPath, StandardCharsets.UTF_8)) {
                String line;
                boolean isHeader = true;
                while ((line = br.readLine()) != null) {
                    if (isHeader) { isHeader = false; continue; }
                    String[] cols = line.split(",");
                    if (cols.length < 6) continue;

                    String rawRoom = cols[0].trim();
                    if (rawRoom.toUpperCase().matches(".*(LG|LGO|LAB)[-_ ]*0*20[12].*")) {
                        continue; // Regla institucional: excluir LG0201 y LG0202
                    }

                    String normalizedCode = rawRoom.toUpperCase().contains("CUM")
                            ? "CUM"
                            : (rawRoom.toUpperCase().contains("811") ? "600" : rawRoom.replaceAll("\\D", "").replaceFirst("^0+", ""));

                    Aula targetAula = todasLasAulas.stream()
                            .filter(a -> a.getCodigo().equalsIgnoreCase(normalizedCode))
                            .findFirst()
                            .orElse(null);

                    if (targetAula != null) {
                        ClaseOficial c = new ClaseOficial();
                        c.setAulaId(targetAula.getId());
                        c.setCodigoOrigen(rawRoom);
                        c.setMateria(cols[1].trim());
                        c.setDocente(cols[2].trim());
                        c.setDiaSemana(cols[3].trim());
                        c.setHoraInicio(cols[4].trim());
                        c.setHoraFin(cols[5].trim());
                        claseDAO.crear(c);
                        importedCount++;
                    }
                }
            }
        }

        Usuario user = (Usuario) req.getSession().getAttribute("usuarioAutenticado");
        claseDAO.registrarArchivoSubido(user != null ? user.getId() : 1, submittedName, targetPath.toString(), importedCount);
        req.getSession().setAttribute("flashSuccess", "Archivo '" + submittedName + "' guardado en servidor (" + importedCount + " clases importadas).");
    }
}
