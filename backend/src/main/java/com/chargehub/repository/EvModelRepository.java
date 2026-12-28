package com.chargehub.repository;

import com.chargehub.domain.EvModel;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface EvModelRepository extends JpaRepository<EvModel, Long> {
    Optional<EvModel> findBySlug(String slug);
}
