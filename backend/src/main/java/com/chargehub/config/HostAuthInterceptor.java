package com.chargehub.config;

import com.chargehub.web.HostAuthController;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.stereotype.Component;
import org.springframework.web.servlet.HandlerInterceptor;

/**
 * Protects /api/host/** endpoints by validating the X-Host-Token header.
 */
@Component
public class HostAuthInterceptor implements HandlerInterceptor {

    private final HostAuthController hostAuthController;

    public HostAuthInterceptor(HostAuthController hostAuthController) {
        this.hostAuthController = hostAuthController;
    }

    @Override
    public boolean preHandle(HttpServletRequest req, HttpServletResponse res, Object handler) throws Exception {
        if ("OPTIONS".equalsIgnoreCase(req.getMethod())) {
            return true;
        }
        String token = req.getHeader("X-Host-Token");
        if (!hostAuthController.isValidToken(token)) {
            res.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
            res.setContentType("application/json;charset=UTF-8");
            res.getWriter().write("{\"error\":\"Vui lòng đăng nhập tài khoản Đối tác (/host)\"}");
            return false;
        }
        return true;
    }
}
