package com.chargehub.repository;

import com.chargehub.domain.ChargingSession;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface ChargingSessionRepository extends JpaRepository<ChargingSession, Long> {
    Optional<ChargingSession> findByPaymentRef(String paymentRef);
    List<ChargingSession> findByStatus(ChargingSession.SessionStatus status);
    List<ChargingSession> findByPortCodeOrderByCreatedAtDesc(String portCode);
    List<ChargingSession> findByDriverPhoneOrderByCreatedAtDesc(String driverPhone);
    Optional<ChargingSession> findFirstByPortCodeAndStatus(String portCode, ChargingSession.SessionStatus status);
}
