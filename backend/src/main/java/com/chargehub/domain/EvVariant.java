package com.chargehub.domain;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;

@Entity
@Table(name = "ev_variants")
public class EvVariant {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "model_id", nullable = false)
    @JsonIgnore
    private EvModel model;

    @Column(nullable = false)
    private String name;

    private long priceVnd;
    private double batteryKwh;
    private int rangeKm;
    private double motorKw;
    private String chargeTimeLabel;
    private String connectorTypes; // e.g., "CCS2, Type 2" or "220V Dân dụng"
    private String batteryType;    // e.g., "LFP", "Blade LFP", "Lithium-ion"
    private String compatibleNetwork; // e.g., "V-Green + ChargeHub", "Bên thứ ba (CCS2/Type 2)"
    private String sourceUrl;
    private String verifiedAt;

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public EvModel getModel() { return model; }
    public void setModel(EvModel model) { this.model = model; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public long getPriceVnd() { return priceVnd; }
    public void setPriceVnd(long priceVnd) { this.priceVnd = priceVnd; }
    public double getBatteryKwh() { return batteryKwh; }
    public void setBatteryKwh(double batteryKwh) { this.batteryKwh = batteryKwh; }
    public int getRangeKm() { return rangeKm; }
    public void setRangeKm(int rangeKm) { this.rangeKm = rangeKm; }
    public double getMotorKw() { return motorKw; }
    public void setMotorKw(double motorKw) { this.motorKw = motorKw; }
    public String getChargeTimeLabel() { return chargeTimeLabel; }
    public void setChargeTimeLabel(String chargeTimeLabel) { this.chargeTimeLabel = chargeTimeLabel; }
    public String getConnectorTypes() { return connectorTypes; }
    public void setConnectorTypes(String connectorTypes) { this.connectorTypes = connectorTypes; }
    public String getBatteryType() { return batteryType; }
    public void setBatteryType(String batteryType) { this.batteryType = batteryType; }
    public String getCompatibleNetwork() { return compatibleNetwork; }
    public void setCompatibleNetwork(String compatibleNetwork) { this.compatibleNetwork = compatibleNetwork; }
    public String getSourceUrl() { return sourceUrl; }
    public void setSourceUrl(String sourceUrl) { this.sourceUrl = sourceUrl; }
    public String getVerifiedAt() { return verifiedAt; }
    public void setVerifiedAt(String verifiedAt) { this.verifiedAt = verifiedAt; }
}
