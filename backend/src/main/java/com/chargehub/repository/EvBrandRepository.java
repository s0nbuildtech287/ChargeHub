package com.chargehub.repository;

import com.chargehub.domain.EvBrand;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface EvBrandRepository extends JpaRepository<EvBrand, Long> {
    Optional<EvBrand> findBySlug(String slug);
}
