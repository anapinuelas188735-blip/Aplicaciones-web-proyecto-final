package com.itson.aulas.dao;

import javax.naming.InitialContext;
import javax.sql.DataSource;
import java.io.InputStream;
import java.sql.Connection;
import java.sql.DriverManager;
import java.sql.SQLException;
import java.util.Properties;

/**
 * Fabrica de conexiones JDBC.
 * Prioriza el DataSource JNDI configurado en Apache Tomcat (context.xml)
 * y utiliza archivo externo db.properties / variables de entorno como respaldo.
 * No contiene credenciales en el codigo fuente.
 */
public final class ConexionDB {
    private ConexionDB() {}

    public static Connection getConnection() throws SQLException {
        // 1. Intentar obtener conexion via JNDI (META-INF/context.xml)
        try {
            InitialContext ctx = new InitialContext();
            DataSource ds = (DataSource) ctx.lookup("java:comp/env/jdbc/AulasDB");
            if (ds != null) {
                return ds.getConnection();
            }
        } catch (Exception ignored) {
            // Si no se ejecuta bajo JNDI, continuar con propiedades externas
        }

        // 2. Respaldo via variables de entorno o archivo db.properties
        String url = System.getenv("DB_URL");
        String user = System.getenv("DB_USER");
        String password = System.getenv("DB_PASSWORD");

        if (url == null || user == null || password == null) {
            try (InputStream is = ConexionDB.class.getClassLoader().getResourceAsStream("db.properties")) {
                if (is != null) {
                    Properties props = new Properties();
                    props.load(is);
                    if (url == null) url = props.getProperty("db.url");
                    if (user == null) user = props.getProperty("db.user");
                    if (password == null) password = props.getProperty("db.password");
                }
            } catch (Exception e) {
                throw new SQLException("No se pudo cargar db.properties externo", e);
            }
        }

        if (url == null || user == null || password == null) {
            throw new SQLException("Configuracion de base de datos no encontrada en JNDI, entorno ni db.properties");
        }

        try {
            Class.forName("com.mysql.cj.jdbc.Driver");
        } catch (ClassNotFoundException e) {
            throw new SQLException("Driver JDBC MySQL no encontrado", e);
        }

        return DriverManager.getConnection(url, user, password);
    }
}
