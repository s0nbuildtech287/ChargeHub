package com.chargehub.iot;

/**
 * Hardware abstraction for ChargeHub smart charging ports.
 * Swap SimulatedChargerController for TuyaCloudAdapter or MqttDinRailAdapter
 * without changing billing or UI logic.
 */
public interface ChargerController {

    record TelemetryReading(
            boolean relayClosed,
            double currentWatts,
            double deltaKwh,
            int socPercent,
            boolean faultDetected
    ) {}

    void turnOn(String portCode, int maxPowerWatts);

    void turnOff(String portCode);

    TelemetryReading pollTelemetry(String portCode);

    void injectFault(String portCode, boolean fault);
}
