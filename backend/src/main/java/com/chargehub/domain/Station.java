package com.chargehub.domain;

import jakarta.persistence.*;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "stations")
public class Station {

    public enum SourceType {
        CHARGEHUB,
        VGREEN,
        PUBLIC_OTHER,
        COMMUNITY
    }

    public enum VehicleSupport {
        SCOOTER,
        CAR,
        BOTH
    }

    public enum CrowdStatus {
        AVAILABLE,
        BUSY,
        BROKEN,
        UNKNOWN
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private String address;

    @Column(nullable = false)
    private String city; // "Hanoi" | "HCMC"

    @Column(nullable = false)
    private double lat;

    @Column(nullable = false)
    private double lng;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private SourceType sourceType;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private VehicleSupport vehicleSupport = VehicleSupport.SCOOTER;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private CrowdStatus crowdStatus = CrowdStatus.AVAILABLE;

    private String hostName;
    private String hostPhone;
    private String amenities; // e.g., "Cơm trưa, Trà đá, Wi-Fi, Có mái che"
    private Long pricePerKwhVnd = 4000L;

    @Column(unique = true)
    private String externalOsmId;

    private Instant lastReportedAt;
    private Instant createdAt = Instant.now();

    @OneToMany(mappedBy = "station", cascade = CascadeType.ALL, fetch = FetchType.EAGER)
    private List<Port> ports = new ArrayList<>();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }
    public String getCity() { return city; }
    public void setCity(String city) { this.city = city; }
    public double getLat() { return lat; }
    public void setLat(double lat) { this.lat = lat; }
    public double getLng() { return lng; }
    public void setLng(double lng) { this.lng = lng; }
    public SourceType getSourceType() { return sourceType; }
    public void setSourceType(SourceType sourceType) { this.sourceType = sourceType; }
    public VehicleSupport getVehicleSupport() { return vehicleSupport; }
    public void setVehicleSupport(VehicleSupport vehicleSupport) { this.vehicleSupport = vehicleSupport; }
    public CrowdStatus getCrowdStatus() { return crowdStatus; }
    public void setCrowdStatus(CrowdStatus crowdStatus) { this.crowdStatus = crowdStatus; }
    public String getHostName() { return hostName; }
    public void setHostName(String hostName) { this.hostName = hostName; }
    public String getHostPhone() { return hostPhone; }
    public void setHostPhone(String hostPhone) { this.hostPhone = hostPhone; }
    public String getAmenities() { return amenities; }
    public void setAmenities(String amenities) { this.amenities = amenities; }
    public Long getPricePerKwhVnd() { return pricePerKwhVnd; }
    public void setPricePerKwhVnd(Long pricePerKwhVnd) { this.pricePerKwhVnd = pricePerKwhVnd; }
    public String getExternalOsmId() { return externalOsmId; }
    public void setExternalOsmId(String externalOsmId) { this.externalOsmId = externalOsmId; }
    public Instant getLastReportedAt() { return lastReportedAt; }
    public void setLastReportedAt(Instant lastReportedAt) { this.lastReportedAt = lastReportedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public List<Port> getPorts() { return ports; }
    public void setPorts(List<Port> ports) { this.ports = ports; }
}
