package com.chargehub.domain;

import jakarta.persistence.*;
import java.time.Instant;

@Entity
@Table(name = "station_news_leads")
public class StationNewsLead {

    public enum LeadStatus {
        PENDING,
        APPROVED,
        DISMISSED
    }

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 500)
    private String title;

    @Column(nullable = false, unique = true, length = 1000)
    private String sourceUrl;

    private String publisher;
    private String publishedAt;
    private String detectedPlace;
    private String category = "HA_TANG";

    @Enumerated(EnumType.STRING)
    @Column(nullable = false)
    private LeadStatus status = LeadStatus.PENDING;

    private Instant createdAt = Instant.now();

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getSourceUrl() { return sourceUrl; }
    public void setSourceUrl(String sourceUrl) { this.sourceUrl = sourceUrl; }
    public String getPublisher() { return publisher; }
    public void setPublisher(String publisher) { this.publisher = publisher; }
    public String getPublishedAt() { return publishedAt; }
    public void setPublishedAt(String publishedAt) { this.publishedAt = publishedAt; }
    public String getDetectedPlace() { return detectedPlace; }
    public void setDetectedPlace(String detectedPlace) { this.detectedPlace = detectedPlace; }
    public String getCategory() { return category; }
    public void setCategory(String category) { this.category = category; }
    public LeadStatus getStatus() { return status; }
    public void setStatus(LeadStatus status) { this.status = status; }
    public Instant getCreatedAt() { return createdAt; }
    public void setCreatedAt(Instant createdAt) { this.createdAt = createdAt; }
}
