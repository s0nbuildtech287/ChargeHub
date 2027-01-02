package com.chargehub.service;

import com.chargehub.domain.AppUser;
import com.chargehub.domain.UserSession;
import com.chargehub.repository.AppUserRepository;
import com.chargehub.repository.UserSessionRepository;
import jakarta.servlet.http.Cookie;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import javax.crypto.SecretKeyFactory;
import javax.crypto.spec.PBEKeySpec;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.Base64;
import java.util.Optional;

@Service
public class UserAuthService {

    public static final String SESSION_COOKIE = "ch_session";
    private static final int ITERATIONS = 65536;
    private static final int KEY_LENGTH = 256;

    private final AppUserRepository userRepository;
    private final UserSessionRepository sessionRepository;
    private final SecureRandom random = new SecureRandom();

    public UserAuthService(AppUserRepository userRepository, UserSessionRepository sessionRepository) {
        this.userRepository = userRepository;
        this.sessionRepository = sessionRepository;
    }

    @Transactional
    public AppUser seedUserIfMissing(String email, String rawPassword, String displayName, AppUser.Role role) {
        String cleanEmail = email.trim().toLowerCase();
        return userRepository.findByEmailIgnoreCase(cleanEmail).orElseGet(() -> {
            AppUser u = new AppUser();
            u.setEmail(cleanEmail);
            u.setDisplayName(displayName);
            u.setPasswordHash(hashPassword(rawPassword));
            u.setRole(role);
            return userRepository.save(u);
        });
    }

    @Transactional
    public UserSession register(String email, String password, String displayName) {
        String cleanEmail = email == null ? "" : email.trim().toLowerCase();
        if (!cleanEmail.isEmpty() && !cleanEmail.contains("@") && !cleanEmail.contains(" ")) {
            cleanEmail = cleanEmail + "@chargehub.vn";
        }
        if (cleanEmail.isEmpty() || !cleanEmail.contains("@")) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Email hoặc tên đăng nhập không hợp lệ.");
        }
        if (password == null || password.length() < 6) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mật khẩu tối thiểu 6 ký tự.");
        }
        if (userRepository.findByEmailIgnoreCase(cleanEmail).isPresent()) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Email này đã được đăng ký.");
        }

        AppUser user = new AppUser();
        user.setEmail(cleanEmail);
        user.setDisplayName(displayName != null && !displayName.isBlank()
                ? displayName.trim()
                : cleanEmail.substring(0, cleanEmail.indexOf('@')));
        user.setPasswordHash(hashPassword(password));
        user.setRole(AppUser.Role.DRIVER);
        user = userRepository.save(user);

        return createSession(user);
    }

    @Transactional
    public UserSession login(String email, String password) {
        String cleanEmail = email == null ? "" : email.trim().toLowerCase();
        if (!cleanEmail.isEmpty() && !cleanEmail.contains("@") && !cleanEmail.contains(" ")) {
            cleanEmail = cleanEmail + "@chargehub.vn";
        }
        AppUser user = userRepository.findByEmailIgnoreCase(cleanEmail)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sai tài khoản hoặc mật khẩu."));

        if (!verifyPassword(password != null ? password : "", user.getPasswordHash())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Sai email hoặc mật khẩu.");
        }
        return createSession(user);
    }

    @Transactional
    public void logout(String token) {
        if (token != null && !token.isBlank()) {
            sessionRepository.deleteByToken(token);
        }
    }

    public Optional<AppUser> resolveUser(HttpServletRequest req) {
        String token = extractToken(req);
        if (token == null || token.isBlank()) return Optional.empty();
        return sessionRepository.findByToken(token)
                .filter(s -> s.getExpiresAt().isAfter(Instant.now()))
                .map(UserSession::getUser);
    }

    public AppUser requireUser(HttpServletRequest req) {
        return resolveUser(req).orElseThrow(() ->
                new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Vui lòng đăng nhập để thực hiện thao tác này.")
        );
    }

    public String extractToken(HttpServletRequest req) {
        String auth = req.getHeader("Authorization");
        if (auth != null && auth.startsWith("Bearer ")) {
            String bearer = auth.substring(7).trim();
            if (!bearer.isEmpty()) return bearer;
        }
        return extractCookie(req, SESSION_COOKIE);
    }

    public String extractCookie(HttpServletRequest req, String name) {
        Cookie[] cookies = req.getCookies();
        if (cookies == null) return null;
        for (Cookie c : cookies) {
            if (name.equals(c.getName())) return c.getValue();
        }
        return null;
    }

    private UserSession createSession(AppUser user) {
        byte[] bytes = new byte[32];
        random.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);

        UserSession session = new UserSession();
        session.setToken(token);
        session.setUser(user);
        session.setExpiresAt(Instant.now().plus(30, ChronoUnit.DAYS));
        return sessionRepository.save(session);
    }

    private String hashPassword(String password) {
        byte[] salt = new byte[16];
        random.nextBytes(salt);
        byte[] hash = pbkdf2(password, salt);
        return Base64.getEncoder().encodeToString(salt) + ":" + Base64.getEncoder().encodeToString(hash);
    }

    private boolean verifyPassword(String password, String stored) {
        if (stored == null || !stored.contains(":")) return false;
        String[] parts = stored.split(":", 2);
        byte[] salt = Base64.getDecoder().decode(parts[0]);
        byte[] expected = Base64.getDecoder().decode(parts[1]);
        byte[] actual = pbkdf2(password, salt);
        return MessageDigest.isEqual(expected, actual);
    }

    private byte[] pbkdf2(String password, byte[] salt) {
        try {
            PBEKeySpec spec = new PBEKeySpec(password.toCharArray(), salt, ITERATIONS, KEY_LENGTH);
            SecretKeyFactory skf = SecretKeyFactory.getInstance("PBKDF2WithHmacSHA256");
            return skf.generateSecret(spec).getEncoded();
        } catch (Exception e) {
            throw new IllegalStateException("Password hashing failed", e);
        }
    }
}
