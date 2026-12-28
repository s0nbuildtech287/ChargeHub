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
