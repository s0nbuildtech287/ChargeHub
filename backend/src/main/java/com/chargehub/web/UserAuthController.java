package com.chargehub.web;

import com.chargehub.domain.AppUser;
import com.chargehub.domain.UserSession;
import com.chargehub.service.RateLimitService;
import com.chargehub.service.UserAuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.http.HttpHeaders;
import org.springframework.http.ResponseCookie;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class UserAuthController {

    public record RegisterRequest(String email, String password, String displayName) {}
    public record LoginRequest(String email, String password) {}

    private final UserAuthService authService;
    private final RateLimitService rateLimitService;

    public UserAuthController(UserAuthService authService, RateLimitService rateLimitService) {
        this.authService = authService;
        this.rateLimitService = rateLimitService;
    }

    @PostMapping("/register")
    public Map<String, Object> register(
            @RequestBody RegisterRequest req,
            HttpServletRequest httpReq,
            HttpServletResponse httpRes
    ) {
        rateLimitService.checkLimit("auth:" + httpReq.getRemoteAddr(), 15, 300);
        UserSession session = authService.register(req.email(), req.password(), req.displayName());
        setSessionCookie(httpRes, session.getToken(), Duration.ofDays(30));
        return Map.of("user", session.getUser(), "token", session.getToken());
    }

    @PostMapping("/login")
    public Map<String, Object> login(
            @RequestBody LoginRequest req,
            HttpServletRequest httpReq,
            HttpServletResponse httpRes
    ) {
        rateLimitService.checkLimit("auth:" + httpReq.getRemoteAddr(), 15, 300);
        UserSession session = authService.login(req.email(), req.password());
        setSessionCookie(httpRes, session.getToken(), Duration.ofDays(30));
        return Map.of("user", session.getUser(), "token", session.getToken());
    }

    @PostMapping("/logout")
    public Map<String, Object> logout(HttpServletRequest httpReq, HttpServletResponse httpRes) {
        String token = authService.extractToken(httpReq);
        authService.logout(token);
        setSessionCookie(httpRes, "", Duration.ZERO);
        return Map.of("ok", true);
    }

    @GetMapping("/me")
    public Map<String, Object> me(HttpServletRequest httpReq) {
        AppUser user = authService.resolveUser(httpReq).orElse(null);
        return java.util.Collections.singletonMap("user", user);
    }

    private void setSessionCookie(HttpServletResponse res, String value, Duration maxAge) {
        ResponseCookie cookie = ResponseCookie.from(UserAuthService.SESSION_COOKIE, value)
                .httpOnly(true)
                .path("/")
                .sameSite("Lax")
                .maxAge(maxAge)
                .build();
        res.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }
}
