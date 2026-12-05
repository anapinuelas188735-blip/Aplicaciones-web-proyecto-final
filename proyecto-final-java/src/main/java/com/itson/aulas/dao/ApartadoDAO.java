package com.itson.aulas.dao;

import com.itson.aulas.model.Apartado;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;

/**
 * DAO para registro, consulta cronologica y validacion de traslapes en apartados.
 */
public class ApartadoDAO {

    private Apartado mapear(ResultSet rs) throws SQLException {
        Apartado ap = new Apartado();
        ap.setId(rs.getInt("id"));
        ap.setAulaId(rs.getInt("aula_id"));
        ap.setAulaNombre(rs.getString("aula_nombre"));
        ap.setUsuarioId(rs.getInt("usuario_id"));
        ap.setSolicitante(rs.getString("solicitante"));
        ap.setCorreoSolicitante(rs.getString("correo_solicitante"));
        ap.setTecnicoResponsable(rs.getString("tecnico_responsable"));
        ap.setFecha(rs.getString("fecha"));
        ap.setHoraInicio(rs.getString("hora_inicio").substring(0, 5));
        ap.setHoraFin(rs.getString("hora_fin").substring(0, 5));
        ap.setTipoEvento(rs.getString("tipo_evento"));
        ap.setRequiereSoporteAv(rs.getBoolean("requiere_soporte_av"));
        ap.setMotivo(rs.getString("motivo"));
        ap.setArchivoAdjunto(rs.getString("archivo_adjunto"));
        ap.setEstado(rs.getString("estado"));
        return ap;
    }

    /** Lista apartados ordenados del mas actual por fecha al mas antiguo. */
    public List<Apartado> listar(Integer aulaId) throws SQLException {
        List<Apartado> lista = new ArrayList<>();
        StringBuilder sql = new StringBuilder(
            "SELECT ap.*, a.nombre AS aula_nombre FROM apartados ap " +
            "INNER JOIN aulas a ON ap.aula_id = a.id WHERE 1=1 "
        );
        if (aulaId != null && aulaId > 0) {
            sql.append("AND ap.aula_id = ? ");
        }
        sql.append("ORDER BY ap.fecha DESC, ap.hora_inicio DESC");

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

    public Apartado obtenerPorId(int id) throws SQLException {
        String sql = "SELECT ap.*, a.nombre AS aula_nombre FROM apartados ap " +
                     "INNER JOIN aulas a ON ap.aula_id = a.id WHERE ap.id = ?";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? mapear(rs) : null;
            }
        }
    }

    /** Verifica si existe conflicto con una clase oficial o con otro apartado confirmado. */
    public String verificarConflicto(int aulaId, String fecha, String horaInicio, String horaFin) throws SQLException {
        String diaEspanol = mapearDiaSemana(LocalDate.parse(fecha).getDayOfWeek());
        String ini = horaInicio.length() == 5 ? horaInicio + ":00" : horaInicio;
        String fin = horaFin.length() == 5 ? horaFin + ":00" : horaFin;

        String sqlClase = "SELECT materia, docente FROM clases_oficiales " +
                          "WHERE aula_id = ? AND dia_semana = ? AND ? < hora_fin AND ? > hora_inicio LIMIT 1";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sqlClase)) {
            ps.setInt(1, aulaId);
            ps.setString(2, diaEspanol);
            ps.setString(3, ini);
            ps.setString(4, fin);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return "Conflicto con clase oficial: " + rs.getString("materia") + " (" + rs.getString("docente") + ")";
                }
            }
        }

        String sqlApartado = "SELECT solicitante FROM apartados " +
                             "WHERE aula_id = ? AND fecha = ? AND estado = 'Confirmado' AND ? < hora_fin AND ? > hora_inicio LIMIT 1";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sqlApartado)) {
            ps.setInt(1, aulaId);
            ps.setString(2, fecha);
            ps.setString(3, ini);
            ps.setString(4, fin);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    return "Conflicto con apartado existente de: " + rs.getString("solicitante");
                }
            }
        }

        return null;
    }

    public int crear(Apartado ap) throws SQLException {
        String sql = "INSERT INTO apartados (aula_id, usuario_id, solicitante, correo_solicitante, " +
                     "tecnico_responsable, fecha, hora_inicio, hora_fin, tipo_evento, requiere_soporte_av, " +
                     "motivo, archivo_adjunto, estado) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Confirmado')";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setInt(1, ap.getAulaId());
            ps.setInt(2, ap.getUsuarioId());
            ps.setString(3, ap.getSolicitante());
            ps.setString(4, ap.getCorreoSolicitante());
            ps.setString(5, ap.getTecnicoResponsable());
            ps.setString(6, ap.getFecha());
            ps.setString(7, ap.getHoraInicio().length() == 5 ? ap.getHoraInicio() + ":00" : ap.getHoraInicio());
            ps.setString(8, ap.getHoraFin().length() == 5 ? ap.getHoraFin() + ":00" : ap.getHoraFin());
            ps.setString(9, ap.getTipoEvento());
            ps.setBoolean(10, ap.isRequiereSoporteAv());
            ps.setString(11, ap.getMotivo());
            ps.setString(12, ap.getArchivoAdjunto());
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                return keys.next() ? keys.getInt(1) : 0;
            }
        }
    }

    public boolean actualizar(int id, String motivo, String estado) throws SQLException {
        String sql = "UPDATE apartados SET motivo = ?, estado = ? WHERE id = ?";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, motivo);
            ps.setString(2, estado);
            ps.setInt(3, id);
            return ps.executeUpdate() > 0;
        }
    }

    public boolean eliminar(int id) throws SQLException {
        String sql = "DELETE FROM apartados WHERE id = ?";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            return ps.executeUpdate() > 0;
        }
    }

    private String mapearDiaSemana(DayOfWeek dow) {
        return switch (dow) {
            case MONDAY -> "Lunes";
            case TUESDAY -> "Martes";
            case WEDNESDAY -> "Miércoles";
            case THURSDAY -> "Jueves";
            case FRIDAY -> "Viernes";
            case SATURDAY -> "Sábado";
            default -> "Domingo";
        };
    }
}
