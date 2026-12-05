package com.itson.aulas.dao;

import com.itson.aulas.model.Usuario;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;

/**
 * DAO para consulta y autenticacion de usuarios con roles.
 */
public class UsuarioDAO {

    public Usuario buscarPorUsername(String username) throws SQLException {
        String sql = "SELECT u.id, u.rol_id, r.nombre AS rol_nombre, u.username, " +
                     "u.nombre_completo, u.email, u.password_hash, u.activo " +
                     "FROM usuarios u INNER JOIN roles r ON u.rol_id = r.id " +
                     "WHERE u.username = ? AND u.activo = 1";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, username);
            try (ResultSet rs = ps.executeQuery()) {
                if (rs.next()) {
                    Usuario u = new Usuario();
                    u.setId(rs.getInt("id"));
                    u.setRolId(rs.getInt("rol_id"));
                    u.setRolNombre(rs.getString("rol_nombre"));
                    u.setUsername(rs.getString("username"));
                    u.setNombreCompleto(rs.getString("nombre_completo"));
                    u.setEmail(rs.getString("email"));
                    u.setPasswordHash(rs.getString("password_hash"));
                    u.setActivo(rs.getBoolean("activo"));
                    return u;
                }
            }
        }
        return null;
    }

    public int contarUsuarios() throws SQLException {
        String sql = "SELECT COUNT(*) FROM usuarios WHERE activo = 1";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            return rs.next() ? rs.getInt(1) : 0;
        }
    }

    public boolean existeUsernameOEmail(String username, String email) throws SQLException {
        String sql = "SELECT 1 FROM usuarios WHERE username = ? OR email = ? LIMIT 1";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, username);
            ps.setString(2, email);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next();
            }
        }
    }

    /** Registra un nuevo usuario asignando el rol indicado (por defecto TECNICO). */
    public void registrar(Usuario usuario, String nombreRol) throws SQLException {
        String sql = "INSERT INTO usuarios (rol_id, username, nombre_completo, email, password_hash, activo) " +
                     "SELECT r.id, ?, ?, ?, ?, 1 FROM roles r WHERE r.nombre = ? LIMIT 1";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setString(1, usuario.getUsername());
            ps.setString(2, usuario.getNombreCompleto());
            ps.setString(3, usuario.getEmail());
            ps.setString(4, usuario.getPasswordHash());
            ps.setString(5, nombreRol != null && !nombreRol.isBlank() ? nombreRol : "TECNICO");
            ps.executeUpdate();
        }
    }
}
