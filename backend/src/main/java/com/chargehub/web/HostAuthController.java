package com.chargehub.web;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.util.Base64;
import java.util.Map;

@RestController
@RequestMapping("/api/auth/host")
public class HostAuthController {

    public record LoginRequest(String accessCode) {}

    @Value("${chargehub.host.access-code:chargehub2026}")
    private String configuredAccessCode;

    @PostMapping("/login")
    public ResponseEntity<Map<String, Object>> login(@RequestBody LoginRequest req) {
        if (req == null || req.accessCode() == null || !configuredAccessCode.equals(req.accessCode().trim())) {
            return ResponseEntity.status(HttpStatus.UNAUTHORIZED)
                    .body(Map.of("error", "Mã truy cập đối tác không đúng"));
        }
        String token = issueToken(configuredAccessCode);
        return ResponseEntity.ok(Map.of("token", token, "role", "HOST"));
    }

    public boolean isValidToken(String token) {
        if (token == null || token.isBlank()) return false;
        return issueToken(configuredAccessCode).equals(token);
    }

    private String issueToken(String secret) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] hash = md.digest(("CHARGEHUB-HOST:" + secret).getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(hash);
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
