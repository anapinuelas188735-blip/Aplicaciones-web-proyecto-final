package com.itson.aulas.dao;

import com.itson.aulas.model.ClaseOficial;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

/**
 * DAO para gestionar el catalogo oficial de clases (incluyendo dia Sabado y mapeos institucionales).
 */
public class ClaseOficialDAO {

    private ClaseOficial mapear(ResultSet rs) throws SQLException {
        ClaseOficial c = new ClaseOficial();
        c.setId(rs.getInt("id"));
        c.setAulaId(rs.getInt("aula_id"));
        c.setAulaNombre(rs.getString("aula_nombre"));
        c.setCodigoOrigen(rs.getString("codigo_origen"));
        c.setMateria(rs.getString("materia"));
        c.setDocente(rs.getString("docente"));
        c.setNrc(rs.getString("nrc"));
        c.setCarrera(rs.getString("carrera"));
        c.setDiaSemana(rs.getString("dia_semana"));
        c.setHoraInicio(rs.getString("hora_inicio").substring(0, 5));
        c.setHoraFin(rs.getString("hora_fin").substring(0, 5));
        return c;
    }

    public List<ClaseOficial> listarPorAula(Integer aulaId) throws SQLException {
        List<ClaseOficial> lista = new ArrayList<>();
        StringBuilder sql = new StringBuilder(
            "SELECT c.*, a.nombre AS aula_nombre FROM clases_oficiales c " +
            "INNER JOIN aulas a ON c.aula_id = a.id WHERE 1=1 "
        );
        if (aulaId != null && aulaId > 0) {
            sql.append("AND c.aula_id = ? ");
        }
        sql.append("ORDER BY FIELD(c.dia_semana, 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'), c.hora_inicio ASC");

        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            if (aulaId != null && aulaId > 0) {
                ps.setInt(1, aulaId);
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    lista.add(mapear(rs));
                }
            }
        }
        return lista;
    }

    public int crear(ClaseOficial c) throws SQLException {
        String sql = "INSERT INTO clases_oficiales (aula_id, codigo_origen, materia, docente, nrc, carrera, dia_semana, hora_inicio, hora_fin) " +
                     "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setInt(1, c.getAulaId());
            ps.setString(2, c.getCodigoOrigen());
            ps.setString(3, c.getMateria());
            ps.setString(4, c.getDocente());
            ps.setString(5, c.getNrc());
            ps.setString(6, c.getCarrera());
            ps.setString(7, c.getDiaSemana());
            ps.setString(8, c.getHoraInicio().length() == 5 ? c.getHoraInicio() + ":00" : c.getHoraInicio());
            ps.setString(9, c.getHoraFin().length() == 5 ? c.getHoraFin() + ":00" : c.getHoraFin());
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                return keys.next() ? keys.getInt(1) : 0;
            }
        }
    }

    public boolean eliminar(int id) throws SQLException {
        String sql = "DELETE FROM clases_oficiales WHERE id = ?";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            return ps.executeUpdate() > 0;
        }
    }

    public void registrarArchivoSubido(int usuarioId, String nombreArchivo, String rutaServidor, int totalRegistros) throws SQLException {
        String sql = "INSERT INTO catalogos_subidos (usuario_id, nombre_archivo, ruta_servidor, total_registros) VALUES (?, ?, ?, ?)";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, usuarioId);
            ps.setString(2, nombreArchivo);
            ps.setString(3, rutaServidor);
            ps.setInt(4, totalRegistros);
            ps.executeUpdate();
        }
    }

    public List<java.util.Map<String, Object>> listarArchivosSubidos() throws SQLException {
        List<java.util.Map<String, Object>> archivos = new ArrayList<>();
        String sql = "SELECT cs.id, cs.nombre_archivo, cs.total_registros, cs.fecha_subida, u.username " +
                     "FROM catalogos_subidos cs INNER JOIN usuarios u ON cs.usuario_id = u.id " +
                     "ORDER BY cs.fecha_subida DESC LIMIT 20";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                java.util.Map<String, Object> row = new java.util.LinkedHashMap<>();
                row.put("id", rs.getInt("id"));
                row.put("nombreArchivo", rs.getString("nombre_archivo"));
                row.put("totalRegistros", rs.getInt("total_registros"));
                row.put("fechaSubida", rs.getString("fecha_subida"));
                row.put("username", rs.getString("username"));
                archivos.add(row);
            }
        }
        return archivos;
    }
}
