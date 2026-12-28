package com.chargehub.repository;

import com.chargehub.domain.Port;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface PortRepository extends JpaRepository<Port, Long> {
    Optional<Port> findByPortCode(String portCode);
}
