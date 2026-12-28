package com.chargehub.repository;

import com.chargehub.domain.UserFavoriteStation;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface UserFavoriteStationRepository extends JpaRepository<UserFavoriteStation, Long> {
    List<UserFavoriteStation> findByUserIdOrderByCreatedAtDesc(Long userId);
    Optional<UserFavoriteStation> findByUserIdAndStationId(Long userId, Long stationId);
    void deleteByUserIdAndStationId(Long userId, Long stationId);
}
