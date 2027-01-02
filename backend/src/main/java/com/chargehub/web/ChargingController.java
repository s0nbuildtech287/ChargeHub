package com.chargehub.web;

import com.chargehub.domain.ChargingSession;
import com.chargehub.domain.DriverWallet;
import com.chargehub.domain.Port;
import com.chargehub.domain.Station;
import com.chargehub.service.ChargingService;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/charging")
public class ChargingController {

    public record InitiateRequest(
            @NotBlank String portCode,
            String driverPhone,
            @Min(5000) long amountVnd
    ) {}

    public record WebhookSimRequest(@NotBlank String paymentRef) {}

    private final ChargingService chargingService;

    public ChargingController(ChargingService chargingService) {
        this.chargingService = chargingService;
    }

    @GetMapping("/ports/{portCode}")
    public Map<String, Object> getPortInfo(@PathVariable String portCode) {
        return chargingService.getPortDetails(portCode);
    }

    @PostMapping("/initiate")
    public ChargingService.VietQrResponse initiate(@Valid @RequestBody InitiateRequest req) {
        return chargingService.initiateSession(req.portCode(), req.driverPhone(), req.amountVnd());
    }

    @PostMapping("/webhook/simulate")
    public ChargingSession simulateWebhook(@Valid @RequestBody WebhookSimRequest req) {
        return chargingService.confirmPaymentAndStart(req.paymentRef());
    }

    /**
     * Real SePay / PayOS webhook receiver for MB Bank VietQR transfers (memo containing CHxxxxxxxx).
     */
    @PostMapping("/webhook/payment")
    public Map<String, Object> handlePaymentWebhook(@RequestBody Map<String, Object> body) {
        String content = "";
        long amount = 0;

        if (body.get("transferAmount") != null) {
            // SePay format
            content = String.valueOf(body.getOrDefault("content", ""));
            amount = Long.parseLong(String.valueOf(body.get("transferAmount")));
        } else if (body.get("data") instanceof Map<?, ?> data) {
            // PayOS format
            Object desc = data.get("description");
            Object amt = data.get("amount");
            content = desc != null ? String.valueOf(desc) : "";
            amount = amt != null ? Long.parseLong(String.valueOf(amt)) : 0;
        } else {
            Object desc = body.get("content") != null ? body.get("content") : body.get("description");
            Object amt = body.get("amount");
            content = desc != null ? String.valueOf(desc) : "";
            amount = amt != null ? Long.parseLong(String.valueOf(amt)) : 0;
        }

        if (amount <= 0 || content.isBlank()) {
            return Map.of("success", false, "error", "Thông tin giao dịch không hợp lệ");
        }

        java.util.regex.Matcher m = java.util.regex.Pattern
                .compile("CH[A-Z0-9]{6,12}", java.util.regex.Pattern.CASE_INSENSITIVE)
                .matcher(content);
        if (!m.find()) {
            return Map.of("success", false, "error", "Không tìm thấy mã phiên sạc CH... trong nội dung chuyển khoản");
        }

        String paymentRef = m.group().toUpperCase();
        ChargingSession session = chargingService.confirmPaymentAndStart(paymentRef);
        return Map.of("success", true, "paymentRef", paymentRef, "sessionId", session.getId());
    }

    @GetMapping("/sessions/{id}")
    public ChargingSession getSession(@PathVariable Long id) {
        return chargingService.getSession(id);
    }

    @PostMapping("/sessions/{id}/stop")
    public ChargingSession stopByUser(@PathVariable Long id) {
        return chargingService.stopSession(id, false);
    }

    @GetMapping("/wallets/{phone}")
    public DriverWallet getWallet(@PathVariable String phone) {
        return chargingService.getWallet(phone);
    }
}
