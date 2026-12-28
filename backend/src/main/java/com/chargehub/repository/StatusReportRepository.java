package com.chargehub.repository;

import com.chargehub.domain.StatusReport;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface StatusReportRepository extends JpaRepository<StatusReport, Long> {
    List<StatusReport> findTop10ByStationIdOrderByCreatedAtDesc(Long stationId);
    List<StatusReport> findTop30ByUserIdOrderByCreatedAtDesc(Long userId);
}
