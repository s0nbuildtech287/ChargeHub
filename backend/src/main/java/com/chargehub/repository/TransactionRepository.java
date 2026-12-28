package com.chargehub.repository;

import com.chargehub.domain.TransactionRecord;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface TransactionRepository extends JpaRepository<TransactionRecord, Long> {
    List<TransactionRecord> findTop20ByOrderByCreatedAtDesc();
    List<TransactionRecord> findByDriverPhoneOrderByCreatedAtDesc(String driverPhone);
}
