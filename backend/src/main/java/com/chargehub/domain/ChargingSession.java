package com.chargehub.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "charging_sessions")
public class ChargingSession {

    public enum SessionStatus {
        PENDING_PAYMENT,
        ACTIVE,
        COMPLETED_FULL,
        COMPLETED_BUDGET,
        STOPPED_BY_USER,
        STOPPED_BY_HOST
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String portCode;

    @Column(nullable = false)
    private Long stationId;

    @Column(nullable = false)
    private String driverPhone;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SessionStatus status = SessionStatus.PENDING_PAYMENT;

    private long prepaidVnd;
    private long spentVnd = 0L;
    private long refundedVnd = 0L;
    private long pricePerKwhVnd;
    private double kwhDelivered = 0.0;
    private double currentWatts = 0.0;
    private int simulatedSocPercent = 25;

    @Column(unique = true)
    private String paymentRef;

    private Instant startedAt;
    private Instant endedAt;
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getPortCode() { return portCode; }
    public void setPortCode(String portCode) { this.portCode = portCode; }
    public Long getStationId() { return stationId; }
    public void setStationId(Long stationId) { this.stationId = stationId; }
    public String getDriverPhone() { return driverPhone; }
    public void setDriverPhone(String driverPhone) { this.driverPhone = driverPhone; }
    public SessionStatus getStatus() { return status; }
    public void setStatus(SessionStatus status) { this.status = status; }
    public long getPrepaidVnd() { return prepaidVnd; }
    public void setPrepaidVnd(long prepaidVnd) { this.prepaidVnd = prepaidVnd; }
    public long getSpentVnd() { return spentVnd; }
    public void setSpentVnd(long spentVnd) { this.spentVnd = spentVnd; }
    public long getRefundedVnd() { return refundedVnd; }
    public void setRefundedVnd(long refundedVnd) { this.refundedVnd = refundedVnd; }
    public long getPricePerKwhVnd() { return pricePerKwhVnd; }
    public void setPricePerKwhVnd(long pricePerKwhVnd) { this.pricePerKwhVnd = pricePerKwhVnd; }
    public double getKwhDelivered() { return kwhDelivered; }
    public void setKwhDelivered(double kwhDelivered) { this.kwhDelivered = kwhDelivered; }
    public double getCurrentWatts() { return currentWatts; }
    public void setCurrentWatts(double currentWatts) { this.currentWatts = currentWatts; }
    public int getSimulatedSocPercent() { return simulatedSocPercent; }
    public void setSimulatedSocPercent(int simulatedSocPercent) { this.simulatedSocPercent = simulatedSocPercent; }
    public String getPaymentRef() { return paymentRef; }
    public void setPaymentRef(String paymentRef) { this.paymentRef = paymentRef; }
    public Instant getStartedAt() { return startedAt; }
    public void setStartedAt(Instant startedAt) { this.startedAt = startedAt; }
    public Instant getEndedAt() { return endedAt; }
    public void setEndedAt(Instant endedAt) { this.endedAt = endedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
