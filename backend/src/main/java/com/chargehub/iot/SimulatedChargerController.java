package com.chargehub.iot;

import org.springframework.stereotype.Component;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.ThreadLocalRandom;

/**
 * Virtual Charger Simulator for MVP testing without physical IoT hardware.
 * Simulates an EV scooter/car charging curve (fast bulk charge -> trickle <10W at 100% SoC).
 */
@Component
public class SimulatedChargerController implements ChargerController {

    private static class SimState {
        boolean relayClosed = false;
        int maxWatts = 3500;
        int socPercent = 25;
        boolean fault = false;
    }

    private final Map<String, SimState> ports = new ConcurrentHashMap<>();

    @Override
    public void turnOn(String portCode, int maxPowerWatts) {
        SimState state = ports.computeIfAbsent(portCode, k -> new SimState());
        state.relayClosed = true;
        state.maxWatts = maxPowerWatts;
        state.fault = false;
        if (state.socPercent >= 98) {
            state.socPercent = 25;
        }
    }

    @Override
    public void turnOff(String portCode) {
        SimState state = ports.computeIfAbsent(portCode, k -> new SimState());
        state.relayClosed = false;
    }

    @Override
    public TelemetryReading pollTelemetry(String portCode) {
        SimState state = ports.computeIfAbsent(portCode, k -> new SimState());
        if (state.fault) {
            state.relayClosed = false;
            return new TelemetryReading(false, 0.0, 0.0, state.socPercent, true);
        }
        if (!state.relayClosed) {
            return new TelemetryReading(false, 0.0, 0.0, state.socPercent, false);
        }

        // Advance SoC by 3% per 2-second tick so live demos reach full charge in ~50 seconds
        state.socPercent = Math.min(100, state.socPercent + 3);

        if (state.socPercent >= 100) {
            // Trickle power <10W triggers auto-stop in ChargingService
            return new TelemetryReading(true, 6.5, 0.002, 100, false);
        }

        double baseWatts = Math.min(state.maxWatts, 280.0);
        if (state.socPercent > 85) {
            baseWatts = baseWatts * 0.45; // Taper phase
        }
        double jitter = ThreadLocalRandom.current().nextDouble(-12.0, 12.0);
        double watts = Math.max(20.0, Math.round((baseWatts + jitter) * 10.0) / 10.0);

        // Accelerated kWh per tick (~0.045 kWh ~ 180 VND/tick at 4000 VND/kWh) for responsive demo
        double deltaKwh = Math.round((watts / 1000.0) * 0.16 * 1000.0) / 1000.0;

        return new TelemetryReading(true, watts, deltaKwh, state.socPercent, false);
    }

    @Override
    public void injectFault(String portCode, boolean fault) {
        SimState state = ports.computeIfAbsent(portCode, k -> new SimState());
        state.fault = fault;
        if (fault) {
            state.relayClosed = false;
        }
    }
}
