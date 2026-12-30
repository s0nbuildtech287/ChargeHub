package com.chargehub.repository;

import com.chargehub.domain.StationReview;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface StationReviewRepository extends JpaRepository<StationReview, Long> {
    List<StationReview> findTop20ByStationIdOrderByCreatedAtDesc(Long stationId);
}
