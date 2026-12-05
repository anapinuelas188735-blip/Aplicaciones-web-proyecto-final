package com.itson.aulas.dao;

import com.itson.aulas.model.Aula;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.List;

/**
 * DAO para operaciones CRUD completas sobre aulas y laboratorios.
 */
public class AulaDAO {

    private Aula mapear(ResultSet rs) throws SQLException {
        Aula a = new Aula();
        a.setId(rs.getInt("id"));
        a.setEdificioId(rs.getInt("edificio_id"));
        a.setEdificioNombre(rs.getString("edificio_nombre"));
        a.setCodigo(rs.getString("codigo"));
        a.setNombre(rs.getString("nombre"));
        a.setTipo(rs.getString("tipo"));
        a.setCapacidad(rs.getInt("capacidad"));
        a.setTieneCanon(rs.getBoolean("tiene_canon"));
        a.setTieneClima(rs.getBoolean("tiene_clima"));
        a.setTienePantallas(rs.getBoolean("tiene_pantallas"));
        a.setTieneMesas(rs.getBoolean("tiene_mesas"));
        a.setTieneMesabancos(rs.getBoolean("tiene_mesabancos"));
        a.setTieneSillas(rs.getBoolean("tiene_sillas"));
        a.setImagenRuta(rs.getString("imagen_ruta"));
        return a;
    }

    public List<Aula> listar(Integer edificioId, String tipo, Integer capacidadMin, String busqueda) throws SQLException {
        List<Aula> lista = new ArrayList<>();
        StringBuilder sql = new StringBuilder(
            "SELECT a.*, e.nombre AS edificio_nombre " +
            "FROM aulas a INNER JOIN edificios e ON a.edificio_id = e.id WHERE 1=1 "
        );
        List<Object> params = new ArrayList<>();

        if (edificioId != null && edificioId > 0) {
            sql.append("AND a.edificio_id = ? ");
            params.add(edificioId);
        }
        if (tipo != null && !tipo.isBlank() && !"all".equalsIgnoreCase(tipo)) {
            sql.append("AND a.tipo = ? ");
            params.add(tipo);
        }
        if (capacidadMin != null && capacidadMin > 0) {
            sql.append("AND a.capacidad >= ? ");
            params.add(capacidadMin);
        }
        if (busqueda != null && !busqueda.isBlank()) {
            sql.append("AND (a.nombre LIKE ? OR a.codigo LIKE ? OR e.nombre LIKE ?) ");
            String like = "%" + busqueda.trim() + "%";
            params.add(like);
            params.add(like);
            params.add(like);
        }

        // Orden natural: primero edificios por orden visual, luego codigo numerico (111, 112, 113...)
        sql.append("ORDER BY e.orden_visual ASC, CAST(NULLIF(REGEXP_REPLACE(a.codigo, '[^0-9]', ''), '') AS UNSIGNED) ASC, a.nombre ASC");

        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql.toString())) {
            for (int i = 0; i < params.size(); i++) {
                ps.setObject(i + 1, params.get(i));
            }
            try (ResultSet rs = ps.executeQuery()) {
                while (rs.next()) {
                    lista.add(mapear(rs));
                }
            }
        }
        return lista;
    }

    public Aula obtenerPorId(int id) throws SQLException {
        String sql = "SELECT a.*, e.nombre AS edificio_nombre FROM aulas a " +
                     "INNER JOIN edificios e ON a.edificio_id = e.id WHERE a.id = ?";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            try (ResultSet rs = ps.executeQuery()) {
                return rs.next() ? mapear(rs) : null;
            }
        }
    }

    public int crear(Aula a) throws SQLException {
        String sql = "INSERT INTO aulas (edificio_id, codigo, nombre, tipo, capacidad, " +
                     "tiene_canon, tiene_clima, tiene_pantallas, tiene_mesas, tiene_mesabancos, tiene_sillas, imagen_ruta) " +
                     "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql, Statement.RETURN_GENERATED_KEYS)) {
            ps.setInt(1, a.getEdificioId());
            ps.setString(2, a.getCodigo());
            ps.setString(3, a.getNombre());
            ps.setString(4, a.getTipo());
            ps.setInt(5, a.getCapacidad());
            ps.setBoolean(6, a.isTieneCanon());
            ps.setBoolean(7, a.isTieneClima());
            ps.setBoolean(8, a.isTienePantallas());
            ps.setBoolean(9, a.isTieneMesas());
            ps.setBoolean(10, a.isTieneMesabancos());
            ps.setBoolean(11, a.isTieneSillas());
            ps.setString(12, a.getImagenRuta());
            ps.executeUpdate();
            try (ResultSet keys = ps.getGeneratedKeys()) {
                return keys.next() ? keys.getInt(1) : 0;
            }
        }
    }

    public boolean actualizar(Aula a) throws SQLException {
        String sql = "UPDATE aulas SET edificio_id = ?, codigo = ?, nombre = ?, tipo = ?, capacidad = ?, " +
                     "tiene_canon = ?, tiene_clima = ?, tiene_pantallas = ?, tiene_mesas = ?, " +
                     "tiene_mesabancos = ?, tiene_sillas = ? WHERE id = ?";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, a.getEdificioId());
            ps.setString(2, a.getCodigo());
            ps.setString(3, a.getNombre());
            ps.setString(4, a.getTipo());
            ps.setInt(5, a.getCapacidad());
            ps.setBoolean(6, a.isTieneCanon());
            ps.setBoolean(7, a.isTieneClima());
            ps.setBoolean(8, a.isTienePantallas());
            ps.setBoolean(9, a.isTieneMesas());
            ps.setBoolean(10, a.isTieneMesabancos());
            ps.setBoolean(11, a.isTieneSillas());
            ps.setInt(12, a.getId());
            return ps.executeUpdate() > 0;
        }
    }

    public boolean eliminar(int id) throws SQLException {
        String sql = "DELETE FROM aulas WHERE id = ?";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql)) {
            ps.setInt(1, id);
            return ps.executeUpdate() > 0;
        }
    }
}
