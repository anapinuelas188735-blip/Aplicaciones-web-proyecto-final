package com.itson.aulas.util;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;

/**
 * Utilidad criptografica para calcular y verificar hashes de contraseñas (SHA-256).
 * Evita almacenar o comparar contraseñas en texto plano.
 */
public final class PasswordUtil {
    private PasswordUtil() {}

    public static String sha256(String plainText) {
        if (plainText == null) return "";
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(plainText.getBytes(StandardCharsets.UTF_8));
            StringBuilder hex = new StringBuilder();
            for (byte b : digest) {
                String h = Integer.toHexString(0xff & b);
                if (h.length() == 1) hex.append('0');
                hex.append(h);
            }
            return hex.toString();
        } catch (NoSuchAlgorithmException e) {
            throw new IllegalStateException("Algoritmo SHA-256 no disponible", e);
        }
    }

    public static boolean matches(String plainText, String storedHash) {
        if (plainText == null || storedHash == null) return false;
        return MessageDigest.isEqual(
            sha256(plainText).getBytes(StandardCharsets.UTF_8),
            storedHash.trim().toLowerCase().getBytes(StandardCharsets.UTF_8)
        );
    }
}
