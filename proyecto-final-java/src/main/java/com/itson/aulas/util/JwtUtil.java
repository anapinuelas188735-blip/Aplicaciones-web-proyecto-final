package com.itson.aulas.util;

import com.google.gson.Gson;
import com.google.gson.JsonObject;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.Properties;

/**
 * Emision y verificacion de JSON Web Tokens (JWT) firmados con HMAC-SHA256.
 * Lee la llave secreta desde variable de entorno JWT_SECRET o db.properties externo.
 */
public final class JwtUtil {
    private static final Gson GSON = new Gson();
    private static final long EXPIRATION_MS = 1000L * 60 * 60 * 8; // 8 horas

    private JwtUtil() {}

    private static String getSecret() {
        String envSecret = System.getenv("JWT_SECRET");
        if (envSecret != null && !envSecret.isBlank()) {
            return envSecret;
        }
        try (InputStream is = JwtUtil.class.getClassLoader().getResourceAsStream("db.properties")) {
            if (is != null) {
                Properties props = new Properties();
                props.load(is);
                String propSecret = props.getProperty("jwt.secret");
                if (propSecret != null && !propSecret.isBlank()) {
                    return propSecret;
                }
            }
        } catch (Exception ignored) {
        }
        throw new IllegalStateException("JWT_SECRET no configurado en entorno ni en db.properties");
    }

    public static String generateToken(int userId, String username, String role) {
        long nowSec = System.currentTimeMillis() / 1000L;
        long expSec = (System.currentTimeMillis() + EXPIRATION_MS) / 1000L;

        JsonObject header = new JsonObject();
        header.addProperty("alg", "HS256");
        header.addProperty("typ", "JWT");

        JsonObject payload = new JsonObject();
        payload.addProperty("sub", username);
        payload.addProperty("uid", userId);
        payload.addProperty("rol", role);
        payload.addProperty("iat", nowSec);
        payload.addProperty("exp", expSec);

        String encodedHeader = base64UrlEncode(GSON.toJson(header).getBytes(StandardCharsets.UTF_8));
        String encodedPayload = base64UrlEncode(GSON.toJson(payload).getBytes(StandardCharsets.UTF_8));
        String signingInput = encodedHeader + "." + encodedPayload;
        String signature = hmacSha256(signingInput, getSecret());

        return signingInput + "." + signature;
    }

    public static JsonObject validateAndParse(String token) {
        if (token == null || token.isBlank()) return null;
        String[] parts = token.split("\\.");
        if (parts.length != 3) return null;

        String signingInput = parts[0] + "." + parts[1];
        String expectedSig = hmacSha256(signingInput, getSecret());
        if (!MessageDigest.isEqual(
                expectedSig.getBytes(StandardCharsets.UTF_8),
                parts[2].getBytes(StandardCharsets.UTF_8))) {
            return null;
        }

        String payloadJson = new String(Base64.getUrlDecoder().decode(parts[1]), StandardCharsets.UTF_8);
        JsonObject payload = GSON.fromJson(payloadJson, JsonObject.class);
        long nowSec = System.currentTimeMillis() / 1000L;
        if (payload == null || !payload.has("exp") || payload.get("exp").getAsLong() < nowSec) {
            return null;
        }
        return payload;
    }

    private static String hmacSha256(String data, String secret) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(secret.getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            byte[] sig = mac.doFinal(data.getBytes(StandardCharsets.UTF_8));
            return base64UrlEncode(sig);
        } catch (Exception e) {
            throw new IllegalStateException("Error al firmar JWT", e);
        }
    }

    private static String base64UrlEncode(byte[] bytes) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
