package com.itson.aulas.dao;

import com.itson.aulas.model.Edificio;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.SQLException;
import java.util.ArrayList;
import java.util.List;

/**
 * DAO para consulta de edificios universitarios ordenados.
 */
public class EdificioDAO {

    public List<Edificio> listarTodos() throws SQLException {
        List<Edificio> lista = new ArrayList<>();
        String sql = "SELECT id, nombre, orden_visual, descripcion FROM edificios ORDER BY orden_visual ASC, nombre ASC";
        try (Connection conn = ConexionDB.getConnection();
             PreparedStatement ps = conn.prepareStatement(sql);
             ResultSet rs = ps.executeQuery()) {
            while (rs.next()) {
                Edificio e = new Edificio();
                e.setId(rs.getInt("id"));
                e.setNombre(rs.getString("nombre"));
                e.setOrdenVisual(rs.getInt("orden_visual"));
                e.setDescripcion(rs.getString("descripcion"));
                lista.add(e);
            }
        }
        return lista;
    }
}
