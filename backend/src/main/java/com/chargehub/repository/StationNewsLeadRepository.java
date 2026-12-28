package com.chargehub.repository;

import com.chargehub.domain.StationNewsLead;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface StationNewsLeadRepository extends JpaRepository<StationNewsLead, Long> {
    Optional<StationNewsLead> findBySourceUrl(String sourceUrl);
    List<StationNewsLead> findTop25ByStatusOrderByCreatedAtDesc(StationNewsLead.LeadStatus status);
}
