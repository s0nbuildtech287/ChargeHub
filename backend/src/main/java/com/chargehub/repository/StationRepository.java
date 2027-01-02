package com.chargehub.repository;

import com.chargehub.domain.Station;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;

public interface StationRepository extends JpaRepository<Station, Long> {
    Optional<Station> findByExternalOsmId(String externalOsmId);
    List<Station> findByCityIgnoreCase(String city);
    List<Station> findBySourceType(Station.SourceType sourceType);
    List<Station> findBySourceTypeIn(List<Station.SourceType> sourceTypes);
    long countBySourceType(Station.SourceType sourceType);

    @Query("SELECT s FROM Station s WHERE s.lat BETWEEN :minLat AND :maxLat AND s.lng BETWEEN :minLng AND :maxLng")
    List<Station> findInViewport(
            @Param("minLat") double minLat,
            @Param("maxLat") double maxLat,
            @Param("minLng") double minLng,
            @Param("maxLng") double maxLng
    );

    List<Station> findTop10ByAddressResolvedFalseOrAddressResolvedIsNullOrderByIdAsc();
}
