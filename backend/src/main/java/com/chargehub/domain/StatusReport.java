package com.chargehub.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "status_reports")
public class StatusReport {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private Long stationId;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private Station.CrowdStatus reportedStatus;

    private String note;
    private String reporterPhone;
    private Long userId;
    private String userName;
    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public Long getStationId() { return stationId; }
    public void setStationId(Long stationId) { this.stationId = stationId; }
    public Station.CrowdStatus getReportedStatus() { return reportedStatus; }
    public void setReportedStatus(Station.CrowdStatus reportedStatus) { this.reportedStatus = reportedStatus; }
    public String getNote() { return note; }
    public void setNote(String note) { this.note = note; }
    public String getReporterPhone() { return reporterPhone; }
    public void setReporterPhone(String reporterPhone) { this.reporterPhone = reporterPhone; }
    public Long getUserId() { return userId; }
    public void setUserId(Long userId) { this.userId = userId; }
    public String getUserName() { return userName; }
    public void setUserName(String userName) { this.userName = userName; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
