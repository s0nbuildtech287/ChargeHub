package com.chargehub.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "ports")
public class Port {

    public enum PortStatus {
        IDLE,
        CHARGING,
        MAINTENANCE,
        FAULT
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String portCode; // e.g., "CH-HN01-P1"

    @Column(nullable = false)
    private String label; // e.g., "Ổ số 1 (220V - 16A)"

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private PortStatus status = PortStatus.IDLE;

    private int maxPowerWatts = 3500;
    private double currentWatts = 0.0;
    private double sessionKwh = 0.0;
    private boolean relayClosed = false;
    private Instant updatedAt = Instant.now();

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "station_id", nullable = false)
    @JsonIgnore
    private Station station;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getPortCode() { return portCode; }
    public void setPortCode(String portCode) { this.portCode = portCode; }
    public String getLabel() { return label; }
    public void setLabel(String label) { this.label = label; }
    public PortStatus getStatus() { return status; }
    public void setStatus(PortStatus status) { this.status = status; }
    public int getMaxPowerWatts() { return maxPowerWatts; }
    public void setMaxPowerWatts(int maxPowerWatts) { this.maxPowerWatts = maxPowerWatts; }
    public double getCurrentWatts() { return currentWatts; }
    public void setCurrentWatts(double currentWatts) { this.currentWatts = currentWatts; }
    public double getSessionKwh() { return sessionKwh; }
    public void setSessionKwh(double sessionKwh) { this.sessionKwh = sessionKwh; }
    public boolean isRelayClosed() { return relayClosed; }
    public void setRelayClosed(boolean relayClosed) { this.relayClosed = relayClosed; }
    public Instant getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(Instant updatedAt) { this.updatedAt = updatedAt; }
    public Station getStation() { return station; }
    public void setStation(Station station) { this.station = station; }
}
