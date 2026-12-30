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

    public enum FacilityType {
        CHARGING,
        BATTERY_SWAP
    }

    public enum VerificationStatus {
        UNVERIFIED,
        VERIFIED,
        OPERATIONAL,
        INACTIVE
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

    private String operatorName;
    private String connectorTypes;
    private Integer maxPowerKw;
    private Integer portCount;
    private String openingHours;
    private String dataSource;
    private Boolean priceEstimated = Boolean.TRUE;
    private Boolean addressResolved;

    @Enumerated(EnumType.STRING)
    private FacilityType facilityType = FacilityType.CHARGING;

    @Enumerated(EnumType.STRING)
    private VerificationStatus verificationStatus = VerificationStatus.UNVERIFIED;

    private String sourceUrl;
    private Instant lastVerifiedAt;
    private Integer cabinetCapacity;

    private String googlePlaceId;
    private Double googleRating;
    private Integer googleReviewCount;

    @Column(columnDefinition = "TEXT")
    private String photosJson;

    @Column(columnDefinition = "TEXT")
    private String externalReviewsJson;

    private Instant placesSyncedAt;

    @Transient
    private Double distanceKm;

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
    public String getOperatorName() { return operatorName; }
    public void setOperatorName(String operatorName) { this.operatorName = operatorName; }
    public String getConnectorTypes() { return connectorTypes; }
    public void setConnectorTypes(String connectorTypes) { this.connectorTypes = connectorTypes; }
    public Integer getMaxPowerKw() { return maxPowerKw; }
    public void setMaxPowerKw(Integer maxPowerKw) { this.maxPowerKw = maxPowerKw; }
    public Integer getPortCount() { return portCount; }
    public void setPortCount(Integer portCount) { this.portCount = portCount; }
    public String getOpeningHours() { return openingHours; }
    public void setOpeningHours(String openingHours) { this.openingHours = openingHours; }
    public String getDataSource() { return dataSource; }
    public void setDataSource(String dataSource) { this.dataSource = dataSource; }
    public Boolean getPriceEstimated() { return priceEstimated; }
    public void setPriceEstimated(Boolean priceEstimated) { this.priceEstimated = priceEstimated; }
    public Boolean getAddressResolved() { return addressResolved; }
    public void setAddressResolved(Boolean addressResolved) { this.addressResolved = addressResolved; }
    public FacilityType getFacilityType() { return facilityType; }
    public void setFacilityType(FacilityType facilityType) { this.facilityType = facilityType; }
    public VerificationStatus getVerificationStatus() { return verificationStatus; }
    public void setVerificationStatus(VerificationStatus verificationStatus) { this.verificationStatus = verificationStatus; }
    public String getSourceUrl() { return sourceUrl; }
    public void setSourceUrl(String sourceUrl) { this.sourceUrl = sourceUrl; }
    public Instant getLastVerifiedAt() { return lastVerifiedAt; }
    public void setLastVerifiedAt(Instant lastVerifiedAt) { this.lastVerifiedAt = lastVerifiedAt; }
    public Integer getCabinetCapacity() { return cabinetCapacity; }
    public void setCabinetCapacity(Integer cabinetCapacity) { this.cabinetCapacity = cabinetCapacity; }
    public String getGooglePlaceId() { return googlePlaceId; }
    public void setGooglePlaceId(String googlePlaceId) { this.googlePlaceId = googlePlaceId; }
    public Double getGoogleRating() { return googleRating; }
    public void setGoogleRating(Double googleRating) { this.googleRating = googleRating; }
    public Integer getGoogleReviewCount() { return googleReviewCount; }
    public void setGoogleReviewCount(Integer googleReviewCount) { this.googleReviewCount = googleReviewCount; }
    public String getPhotosJson() { return photosJson; }
    public void setPhotosJson(String photosJson) { this.photosJson = photosJson; }
    public String getExternalReviewsJson() { return externalReviewsJson; }
    public void setExternalReviewsJson(String externalReviewsJson) { this.externalReviewsJson = externalReviewsJson; }
    public Instant getPlacesSyncedAt() { return placesSyncedAt; }
    public void setPlacesSyncedAt(Instant placesSyncedAt) { this.placesSyncedAt = placesSyncedAt; }
    public Double getDistanceKm() { return distanceKm; }
    public void setDistanceKm(Double distanceKm) { this.distanceKm = distanceKm; }
    public Instant getLastReportedAt() { return lastReportedAt; }
    public void setLastReportedAt(Instant lastReportedAt) { this.lastReportedAt = lastReportedAt; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
    public List<Port> getPorts() { return ports; }
    public void setPorts(List<Port> ports) { this.ports = ports; }
}
