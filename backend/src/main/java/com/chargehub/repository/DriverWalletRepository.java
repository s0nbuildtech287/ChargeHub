package com.chargehub.repository;

import com.chargehub.domain.DriverWallet;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;

public interface DriverWalletRepository extends JpaRepository<DriverWallet, Long> {
    Optional<DriverWallet> findByDriverPhone(String driverPhone);
}
